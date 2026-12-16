// Batch 5a: the tabs on the one sequence. Every test calls the PRODUCTION view-model (src/roadmap/tabModel.js, logic.js, sequence.js);
// nothing here re-implements an ordering. A hand-built world has a hand-written expected order and is run on shuffled copies;
// unordered slots are compared as sets. Run: npm test. In memory only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/sequence.js');
const T = await import('../src/roadmap/tabModel.js');
const { learnUnitsOf } = await import('../src/roadmap/model.js');

const rd = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const practice = rd('practice.json');
const cur = learnerCurriculum(mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice).curriculum, practice);
const layers = rd('evidence.json').layers;
const idx = L.indexCurriculum(cur, layers);
const emptyProgress = () => ({ comps: {}, projects: {}, focus: [], units: {}, sessions: [], ladder: { show: {} }, topics: {}, resources: {} });
const withStatus = (p, map) => { const d = structuredClone(p); for (const [id, status] of Object.entries(map)) d.comps[id] = { ...(d.comps[id] || {}), status }; return d; };
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const shuffled = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ids = (list) => list.map((x) => (typeof x === 'string' ? x : x.id));
const sorted = (a) => [...a].sort();

// ---------------------------------------------------------------- the hand-built world
// Phase 1: A(L1) B(L2) C(L2) D(L1, needs C: a layer that goes back). Phase 2: E(L3, needs B) F(L3), then U1..U3: no rank, no layer
// (an unordered group, like LD-01..03). Phase 3: G(L4, needs E), H(L2, needs E, B, A listed in that scrambled order).
const mk = (id, phase, rank, layer, pillar, prereqs = []) => ({ id, phase, rank, layer, pillar, prereqs, recommended: [], related: [], learn: [], tree: [], criteria: [], priority: 'E', target: 3, hours: 1, title: `Title ${id}`, group: 'g' });
const WORLD = [
  mk('A', 1, 1, 1, 'SF'), mk('B', 1, 2, 2, 'PM', ['A']), mk('C', 1, 3, 2, 'PM', ['A']), mk('D', 1, 4, 1, 'SF', ['C']),
  mk('E', 2, 1, 3, 'AI', ['B']), mk('F', 2, 2, 3, 'AI'),
  mk('U1', 2, undefined, undefined, 'PM'), mk('U2', 2, undefined, undefined, 'PM'), mk('U3', 2, undefined, undefined, 'PM'),
  mk('G', 3, 1, 4, 'EV', ['E']), mk('H', 3, 2, 2, 'GV', ['E', 'B', 'A']),
];
const LAYERS = [{ id: 1, name: 'Foundations', parallelGroup: null }, { id: 2, name: 'Product ∥ Technical', parallelGroup: 'pt' }, { id: 3, name: 'Applied', parallelGroup: null }, { id: 4, name: 'Evaluation ∥ Governance', parallelGroup: 'eg' }];
const EXPECT_ORDER = ['A', 'B', 'C', 'D', 'E', 'F', { unordered: ['U1', 'U2', 'U3'] }, 'G', 'H'];
const world = (comps) => L.indexCurriculum({ competencies: comps, projects: [], resources: [], phases: [{ id: 1 }, { id: 2 }, { id: 3 }], challenges: [] }, LAYERS);
const shape = (i) => i.seq.slots.map((s) => (s.ordered ? s.ids[0] : { unordered: sorted(s.ids) }));
const worlds = () => { const r = rng(7); return [WORLD, ...Array.from({ length: 25 }, () => shuffled(WORLD, r).map((c) => ({ ...c, prereqs: shuffled(c.prereqs, r) })))].map(world); };
const wprog = (map, extra = {}) => ({ ...withStatus(emptyProgress(), map), ...extra });

test('TAB-ORDER the hand-written sequence holds on 26 shuffles (file order and prerequisite order never leak); the group is a set', () => {
  for (const w of worlds()) assert.deepEqual(shape(w), EXPECT_ORDER);
});

test('TAB-RUNS layer runs end exactly when the layer changes; a layer is never gathered; the unlayered slot is one unordered run', () => {
  for (const w of worlds()) {
    const spine = T.mapSpine(w, T.pathItems(w));
    const summary = spine.map((p) => ({ phase: p.phase, runs: p.runs.map((r) => ({ layer: r.layer, ordered: r.ordered, parallel: r.parallel, ids: r.ordered ? r.ids : sorted(r.ids) })) }));
    assert.deepEqual(summary, [
      { phase: 1, runs: [{ layer: 1, ordered: true, parallel: false, ids: ['A'] }, { layer: 2, ordered: true, parallel: true, ids: ['B', 'C'] }, { layer: 1, ordered: true, parallel: false, ids: ['D'] }] },
      { phase: 2, runs: [{ layer: 3, ordered: true, parallel: false, ids: ['E', 'F'] }, { layer: undefined, ordered: false, parallel: false, ids: ['U1', 'U2', 'U3'] }] },
      { phase: 3, runs: [{ layer: 4, ordered: true, parallel: true, ids: ['G'] }, { layer: 2, ordered: true, parallel: true, ids: ['H'] }] },
    ].map((p) => ({ ...p, runs: p.runs.map((r) => ({ ...r, layer: r.layer ?? null })) })));
    assert.equal(spine[1].runs[1].label, 'Leadership (no layer)');
  }
});

test('TAB-RUNS real data: 26 runs, each phase\'s layer sequence is pinned, every competency appears once, and the regressing items stay in place', () => {
  const spine = T.mapSpine(idx, T.pathItems(idx));
  assert.deepEqual(spine.map((p) => p.runs.map((r) => `${r.layer ?? '-'}x${r.ids.length}`).join(' ')), [
    '1x3 2x6 1x1 2x1 4x2', '1x1 2x7 1x1 2x6 3x3 4x4', '2x8 3x3 4x1 2x1 4x8', '2x2 3x4 4x8', '2x2 3x3 4x6', '2x3 3x1 4x1 -x3',
  ]);
  assert.equal(spine.reduce((n, p) => n + p.runs.length, 0), 26);
  const all = spine.flatMap((p) => p.runs.flatMap((r) => r.ids));
  assert.deepEqual(all, idx.seq.list.map((i) => i.id), 'the spine is the sequence, once each');
  const runOf = (id) => spine.flatMap((p) => p.runs).find((r) => r.ids.includes(id));
  assert.equal(runOf('SF-01').layer, 1); assert.equal(runOf('PM-08').layer, 2); assert.notEqual(runOf('SF-01').key, runOf('SF-04').key, 'SF-01 is a later foundation run, not pulled up into the first');
  const ld = spine.at(-1).runs.at(-1); assert.deepEqual([sorted(ld.ids), ld.ordered, ld.layer], [['LD-01', 'LD-02', 'LD-03'], false, null]);
});

// ---------------------------------------------------------------- filtering never reorders
const restrict = (list, keep) => list.filter((id) => keep.has(id));
test('TAB-FILTER every view is the sequence restricted to its ids: pillar, phase, state, text and single-pillar filters keep relative order', () => {
  const full = idx.seq.list.map((i) => i.id);
  const ofPillar = (p) => new Set(cur.competencies.filter((c) => c.pillar === p).map((c) => c.id));
  for (const p of ['SF', 'PM', 'AI', 'EV', 'GV']) {
    assert.deepEqual(ids(T.pathItems(idx, { pillars: [p] })), restrict(full, ofPillar(p)), `pillar filter ${p}`);
    const single = ids(T.pathItems(idx, { path: p }));
    const idxs = single.map((id) => idx.seq.indexOf(id));
    assert.deepEqual(idxs, [...idxs].sort((a, b) => a - b), `single-pillar ${p} keeps sequence order, foundations at their real position`);
    for (const id of cur.competencies.filter((c) => c.pillar === p).map((c) => c.id)) assert.ok(single.includes(id), `${p} path holds its own ${id}`);
  }
  assert.deepEqual(ids(T.pathItems(idx, { path: 'EV' })).filter((id) => id.startsWith('SF')), ['SF-04', 'SF-05', 'SF-03', 'SF-01', 'SF-07'], 'the foundations EV needs, where the order puts them, not last');
  const some = new Set(shuffled(full, rng(3)).slice(0, 30));
  assert.deepEqual(ids(T.pathItems(idx, { only: some })), restrict(full, some));
  for (const ph of idx.phases) assert.deepEqual(ids(T.mapGrid(idx).find((g) => g.phase === ph.id).cells.SF), restrict(full, ofPillar('SF')).filter((id) => idx.byId.get(id).phase === ph.id));
  // the spine of a filtered set is the same relative order
  const filtered = T.mapSpine(idx, T.pathItems(idx, { only: some })).flatMap((p) => p.runs.flatMap((r) => r.ids));
  assert.deepEqual(filtered, restrict(full, some));
});

test('TAB-LAYOUT spine and grid hold the same competencies in the same relative order, and the same layer for each', () => {
  const spine = T.mapSpine(idx, T.pathItems(idx)).flatMap((p) => p.runs.flatMap((r) => r.ids.map((id) => [id, r.layer])));
  const grid = T.mapGrid(idx).flatMap((g) => Object.values(g.cells).flat());
  assert.equal(grid.length, 89);
  assert.deepEqual(spine.map(([id]) => id).sort(), ids(grid).sort());
  // inside one phase and pillar cell, the grid order equals the spine order
  for (const g of T.mapGrid(idx)) for (const [p, cell] of Object.entries(g.cells)) {
    const s = spine.map(([id]) => id).filter((id) => idx.byId.get(id).phase === g.phase && idx.byId.get(id).pillar === p);
    assert.deepEqual(ids(cell), s, `${g.phase}/${p}`);
    for (const i of cell) assert.equal(i.layer, spine.find(([id]) => id === i.id)[1]);
  }
  // the hand-written world
  for (const w of worlds()) {
    const cells = Object.fromEntries(T.mapGrid(w).flatMap((g) => Object.entries(g.cells).map(([p, c]) => [`${g.phase}/${p}`, c])));
    assert.deepEqual(ids(cells['1/SF']), ['A', 'D']); assert.deepEqual(ids(cells['1/PM']), ['B', 'C']); assert.deepEqual(ids(cells['2/AI']), ['E', 'F']);
    assert.deepEqual(sorted(ids(cells['2/PM'])), ['U1', 'U2', 'U3']); assert.deepEqual(ids(cells['3/EV']), ['G']);
  }
  assert.equal(T.spineSide(idx, 'SF-04'), idx.seq.indexOf('SF-04') % 2 === 0 ? 'left' : 'right');
});

// ---------------------------------------------------------------- readiness: one rule everywhere
test('TAB-READY exercise-done (not Demonstrated) meets a prerequisite everywhere; resources-done does not (engine, isLocked, needsFirst, lockReason, Map state, nextUp)', () => {
  for (const w of worlds()) {
    const met = wprog({ A: 'exercise-done' });
    assert.deepEqual(L.needsFirst(w, met, 'B'), []); assert.equal(L.isLocked(w, met, 'B'), false); assert.equal(L.lockReason(w, met, 'B'), null);
    assert.equal(L.stateOf(w, met, 'B'), 'available');
    assert.ok(T.nextUp(w, met).ready.flatMap((s) => s.ids).includes('B'), 'B is ready in Next up');
    assert.ok(S.readyInOrder(w.seq, (id) => L.effectivelyDemonstrated(w, met, id), (id) => L.satisfied(w, met, id)).some((s) => s.ids.includes('B')));
    // the engine's DEFAULT (isMet = isDone, the Batch 3 behaviour) would still hold B back: this is why isMet is wired
    assert.ok(!S.readyInOrder(w.seq, (id) => L.effectivelyDemonstrated(w, met, id)).some((s) => s.ids.includes('B')));
    const learnt = wprog({ A: 'resources-done' });
    assert.deepEqual(L.needsFirst(w, learnt, 'B'), ['A']); assert.equal(L.isLocked(w, learnt, 'B'), true); assert.match(L.lockReason(w, learnt, 'B'), /A/);
    assert.equal(L.stateOf(w, learnt, 'B'), 'locked');
    assert.ok(!T.nextUp(w, learnt).ready.flatMap((s) => s.ids).includes('B'));
  }
});

test('TAB-READY real data: ready (Next up\'s candidates) is exactly "not Demonstrated and not locked", needsFirst agrees with isLocked and with the Map order, for 40 random learners', () => {
  const r = rng(11); const STATUS = L.STATUS_ORDER;
  for (let n = 0; n < 40; n++) {
    let p = emptyProgress();
    for (const c of cur.competencies) if (r() < 0.45) p = withStatus(p, { [c.id]: STATUS[Math.floor(r() * STATUS.length)] });
    const ready = new Set(T.nextUp(idx, p).ready.flatMap((s) => s.ids));
    for (const c of cur.competencies) {
      const needs = L.needsFirst(idx, p, c.id);
      assert.equal(L.isLocked(idx, p, c.id), needs.length > 0, c.id);
      assert.equal(ready.has(c.id), !L.effectivelyDemonstrated(idx, p, c.id) && needs.length === 0, `${c.id} ready`);
      assert.deepEqual(needs.map((x) => idx.seq.indexOf(x)), needs.map((x) => idx.seq.indexOf(x)).sort((a, b) => a - b), `${c.id} needs, in the Map order`);
      assert.deepEqual(L.missingPrereqs(idx, p, c.id), needs);
      if (needs.length) assert.ok(L.lockReason(idx, p, c.id).includes(needs.join(', ')), `${c.id} lockReason names them in that order`);
    }
  }
});

test('TAB-NEEDS "Needs X first" is the same ids in the Map order: hand-written (scrambled prerequisites) and in Next up\'s waiting list', () => {
  for (const w of worlds()) {
    assert.deepEqual(L.needsFirst(w, emptyProgress(), 'H'), ['A', 'B', 'E']);
    assert.match(L.lockReason(w, emptyProgress(), 'H'), /A, B, E/);
    const p = wprog({ H: 'in-progress', A: 'exercise-done' });
    assert.deepEqual(T.nextUp(w, p).waiting, [{ id: 'H', needs: ['B', 'E'] }]);
  }
});

// ---------------------------------------------------------------- Next up
const NU = (p, w = world(WORLD)) => T.nextUp(w, p);
test('TAB-NEXT a new learner: the first ready item; "Then" skips anything not ready; an unordered group is never sampled', () => {
  for (const w of worlds()) {
    const n = NU(emptyProgress(), w);
    assert.equal(n.primary.id, 'A'); assert.equal(n.anyOrder, false); assert.deepEqual(ids(n.then), ['F'], 'B and C need A; the group after F is never sampled');
    assert.deepEqual(n.ready.map((s) => (s.ordered ? s.ids[0] : { unordered: sorted(s.ids) })), ['A', 'F', { unordered: ['U1', 'U2', 'U3'] }]);
    assert.equal(n.primary.inProgress, false); assert.match(n.primary.reason, /next ready/i);
  }
});
test('TAB-NEXT resumes the first ready in-progress item; "Then" is the next ready items in sequence order', () => {
  for (const w of worlds()) {
    const n = NU(wprog({ A: 'demonstrated', B: 'in-progress' }), w);
    assert.equal(n.primary.id, 'B'); assert.equal(n.primary.inProgress, true); assert.match(n.primary.reason, /started/i);
    assert.deepEqual(ids(n.then), ['C', 'F'], 'D needs C and E needs B (only in progress): not ready');
    // an in-progress item that is no longer ready is not picked: it waits, and the first ready item is offered
    const stale = NU(wprog({ B: 'in-progress' }), w);
    assert.equal(stale.primary.id, 'A'); assert.deepEqual(stale.waiting, [{ id: 'B', needs: ['A'] }]);
  }
});
test('TAB-NEXT with every ordered item done, the next ready slot is the unordered group: no primary, every ready member, no preference for progress', () => {
  const done = Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F'].map((id) => [id, 'demonstrated']));
  for (const w of worlds()) {
    const a = NU(wprog(done), w);
    assert.equal(a.primary, null); assert.equal(a.anyOrder, true); assert.deepEqual(sorted(ids(a.group)), ['U1', 'U2', 'U3']);
    assert.deepEqual(ids(a.then), ['G', 'H'], 'the next ordered items after the group');
    const b = NU(wprog({ ...done, U2: 'in-progress' }), w);
    assert.equal(b.primary, null); assert.deepEqual(sorted(ids(b.group)), ['U1', 'U2', 'U3'], 'progress on U2 shows it, never promotes it');
    assert.deepEqual(b.group.filter((g) => g.inProgress).map((g) => g.id), ['U2']);
    assert.deepEqual(sorted(ids(a.group)), sorted(ids(b.group)));
    // the Map's "next" flag marks the whole group, or nothing
    assert.deepEqual(sorted([...T.nextMarker(w, wprog(done))]), ['U1', 'U2', 'U3']);
    assert.deepEqual([...T.nextMarker(w, emptyProgress())], ['A']);
  }
});
test('TAB-NEXT an unordered group that is first ready is shown as Any order even when a later ordered item is in progress (Q3)', () => {
  const done = Object.fromEntries(['A', 'B', 'C', 'D', 'E', 'F'].map((id) => [id, 'demonstrated']));
  for (const w of worlds()) {
    const p = wprog({ ...done, U2: 'in-progress', G: 'in-progress' });
    const a = NU(p, w);
    assert.equal(a.primary, null); assert.equal(a.anyOrder, true);
    assert.deepEqual(sorted(ids(a.group)), ['U1', 'U2', 'U3']);
    assert.deepEqual(sorted([...T.nextMarker(w, p)]), ['U1', 'U2', 'U3']);
  }
});
test('TAB-NEXT nothing ready (everything done) is an empty result; focus is a label and never changes the choice; filters and shuffles do not either', () => {
  const all = Object.fromEntries(WORLD.map((c) => [c.id, 'validated']));
  const n = NU(wprog(all)); assert.deepEqual([n.primary, n.group, n.then, n.waiting, n.ready, n.anyOrder], [null, [], [], [], [], false]);
  const strip = (x) => JSON.stringify({ ...x, primary: x.primary && { ...x.primary, inFocus: 0 }, then: x.then.map((t) => ({ ...t, inFocus: 0 })), ready: x.ready.map((r) => ({ ...r, ids: r.ordered ? r.ids : sorted(r.ids) })) }); // an unordered slot is a set
  const base = wprog({ A: 'demonstrated' });
  const focusDone = { ...base, focus: ['C', 'B'] };
  const a = NU(base); const b = NU(focusDone);
  assert.equal(strip(a), strip(b)); assert.deepEqual(b.then.map((t) => [t.id, t.inFocus]), [['C', true], ['F', false]]); assert.equal(b.primary.id, 'B'); assert.equal(b.primary.inFocus, true);
  for (const w of worlds()) assert.equal(strip(NU(base, w)), strip(a));
});
test('TAB-NEXT real data: a new learner is offered the Batch 1 starting points; Next up reads only readiness and the sequence (not priority, hours or dependents)', () => {
  const n = T.nextUp(idx, emptyProgress());
  assert.deepEqual(sorted(n.ready.flatMap((s) => s.ids)), ['AI-01', 'AI-08', 'EV-01', 'GV-01', 'GV-03', 'PM-01', 'PM-05', 'SF-02', 'SF-04', 'SF-05', 'SF-08']);
  assert.equal(n.primary.id, idx.seq.list.find((i) => n.ready.flatMap((s) => s.ids).includes(i.id)).id, 'the primary is the first ready item in the Map order');
  assert.deepEqual(ids(n.then), idx.seq.list.map((i) => i.id).filter((id) => n.ready.flatMap((s) => s.ids).includes(id) && id !== n.primary.id).slice(0, 2));
  // changing priority and hours of every competency changes nothing
  const twisted = structuredClone(cur); twisted.competencies.forEach((c, i) => { c.priority = ['E', 'I', 'S'][i % 3]; c.hours = (i * 7) % 40 + 1; });
  const t2 = L.indexCurriculum(twisted, layers);
  assert.deepEqual(ids([T.nextUp(t2, emptyProgress()).primary, ...T.nextUp(t2, emptyProgress()).then]), ids([n.primary, ...n.then]));
  // a locked item is never offered (AI-31 needs the AI chain)
  assert.ok(!T.nextUp(idx, withStatus(emptyProgress(), { 'AI-01': 'exercise-done', 'AI-02': 'exercise-done', 'AI-03': 'exercise-done', 'AI-06': 'exercise-done' })).ready.flatMap((s) => s.ids).includes('AI-31'));
});
test('TAB-NEXT Next up and Next move are one function: Today reads a single nextUp result and the old recommender is gone', () => {
  assert.equal(L.recommendations, undefined);
  const today = fs.readFileSync(new URL('../src/roadmap/TodayView.jsx', import.meta.url), 'utf8');
  assert.equal((today.match(/\bnextUp\(/g) || []).length, 1, 'TodayView calls nextUp once; the insight card and the list share it');
  assert.ok(/focusInOrder\(/.test(today) && /layerMatrix\(/.test(today) && /targetRungProgress\(/.test(today));
});

// ---------------------------------------------------------------- focus
test('TAB-FOCUS focus cards follow the Map order, not insertion order; inside an unordered slot the learner\'s own order is kept', () => {
  for (const w of worlds()) {
    assert.deepEqual(T.focusInOrder(w, wprog({}, { focus: ['D', 'A', 'C'] })), ['A', 'C', 'D']);
    assert.deepEqual(T.focusInOrder(w, wprog({}, { focus: ['G', 'U3', 'B'] })), ['B', 'U3', 'G']);
    assert.deepEqual(T.focusInOrder(w, wprog({}, { focus: ['U3', 'U1'] })), ['U3', 'U1']);
  }
  assert.deepEqual(T.focusInOrder(idx, { ...emptyProgress(), focus: ['GV-03', 'SF-04', 'PM-01'] }), ['SF-04', 'PM-01', 'GV-03'].sort((a, b) => idx.seq.indexOf(a) - idx.seq.indexOf(b)));
});

// ---------------------------------------------------------------- the layer x phase matrix
test('TAB-MATRIX hand-written world: five rows, learned apart from demonstrated, totals reconcile', () => {
  const p = wprog({ A: 'demonstrated', B: 'resources-done', D: 'exercise-done', U2: 'validated' });
  for (const w of worlds()) {
    const m = T.layerMatrix(w, p);
    assert.deepEqual(m.rows.map((r) => r.key), [1, 2, 3, 4, 'none']); assert.equal(m.rows[4].label, 'Leadership (no layer)');
    assert.deepEqual([m.cells[1][1].total, m.cells[1][1].learned, m.cells[1][1].demonstrated], [2, 2, 1]); // A demonstrated, D exercise-done (learned, not demonstrated)
    assert.deepEqual([m.cells[2][1].total, m.cells[2][1].learned, m.cells[2][1].demonstrated], [2, 1, 0]); // B resources-done
    assert.deepEqual([m.cells.none[2].total, m.cells.none[2].learned, m.cells.none[2].demonstrated], [3, 1, 1]);
    assert.equal(m.grand.total, WORLD.length);
    assert.equal(m.rowTotals.none.total, 3); assert.equal(m.colTotals[2].total, 5);
    assert.deepEqual(Object.keys(m.grand), ['total', 'learned', 'demonstrated'], 'counts only: no percentage');
    assert.equal(T.layerMatrix(w, p, 'PM').grand.total, 5, 'a pillar filter reconciles to that pillar');
  }
});
test('TAB-MATRIX real data: all competencies counted, never learned < demonstrated, totals reconcile, finishing every unit without the exercise is learned and not demonstrated', () => {
  const r = rng(5); let p = emptyProgress();
  for (const c of cur.competencies) if (r() < 0.4) p = withStatus(p, { [c.id]: L.STATUS_ORDER[Math.floor(r() * 6)] });
  const m = T.layerMatrix(idx, p);
  assert.equal(m.rows.length, 5); assert.equal(m.grand.total, cur.competencies.length); assert.equal(m.grand.total, 89);
  assert.deepEqual(m.cols, [1, 2, 3, 4, 5, 6]);
  for (const row of m.rows) for (const ph of m.cols) { const c = m.cells[row.key][ph]; assert.ok(c.learned >= c.demonstrated && c.total >= c.learned, `${row.key}/${ph}`); }
  assert.equal(m.rowTotals.none.total, 3); assert.equal(m.cells.none[6].total, 3);
  for (const k of ['total', 'learned', 'demonstrated']) {
    assert.equal(m.rows.reduce((n, row) => n + m.rowTotals[row.key][k], 0), m.grand[k]); assert.equal(m.cols.reduce((n, ph) => n + m.colTotals[ph][k], 0), m.grand[k]);
  }
  const c = cur.competencies.find((x) => learnUnitsOf(x).length);
  const q = emptyProgress(); for (const u of learnUnitsOf(c)) q.units[u.unit] = true;
  const cell = T.layerMatrix(idx, q).cells[c.layer ?? 'none'][c.phase];
  assert.deepEqual([cell.learned, cell.demonstrated], [1, 0], `${c.id}: every unit done, no exercise`);
  assert.equal(L.stepsOf(idx, q, c.id).done[1], false);
});

// ---------------------------------------------------------------- target rung and the ladder
test('TAB-RUNG target rung progress: counts and what remains in the Map order with needsFirst; no score, no percentage', () => {
  const rung = { id: 'R', show: ['s1', 's2', 's3'], levels: { H: 2, A: 1, C: 1, E: 2 } };
  for (const w of worlds()) {
    const p = wprog({ A: 'demonstrated', C: 'in-progress' }, { ladder: { show: { R: { [L.textKey('s2')]: true } } } });
    const g = T.targetRungProgress(w, p, rung);
    assert.deepEqual(g, { demonstrated: 1, total: 4, show: { met: 1, total: 3 }, remaining: [{ id: 'C', level: 1, needs: [] }, { id: 'E', level: 2, needs: ['B'] }, { id: 'H', level: 2, needs: ['B', 'E'] }] });
    assert.ok(!('pct' in g) && !('score' in g) && !('hours' in g));
    assert.deepEqual(ids(T.ladderList(w, rung).map((x) => x.c)), ['A', 'C', 'E', 'H'], 'the rung is read in the Map order, whatever order the matrix lists it in');
    assert.deepEqual(ids(T.ladderList(w, rung, { id: 'P', levels: { A: 1, E: 1 } }, { onlyNew: true }).map((x) => x.c)), ['C', 'E', 'H'], 'new = not asked below, or asked at a higher level');
    assert.deepEqual(T.ladderList(w, rung).map((x) => x.layer), [1, 2, 3, 2]);
  }
  const lad = rd('ladder.json'); const real = mergeLadder(rd('curriculum.json'), lad, rd('overrides.json'), practice).ladder;
  for (const r of real.rungs) {
    const list = ids(T.ladderList(idx, r).map((x) => x.c));
    assert.deepEqual(list.map((id) => idx.seq.indexOf(id)), list.map((id) => idx.seq.indexOf(id)).sort((a, b) => a - b), `${r.id} in the Map order`);
    assert.equal(list.length, T.targetRungProgress(idx, emptyProgress(), r).total);
  }
});

// ---------------------------------------------------------------- engine
test('TAB-ENGINE readyInOrder/nextReady: isMet defaults to isDone (the Batch 3 behaviour), and a separate isMet only widens what is ready', () => {
  const w = world(WORLD);
  const dem = new Set(['A']);
  const isDone = (id) => dem.has(id);
  assert.deepEqual(S.nextReady(w.seq, isDone), { ids: ['B'], ordered: true });
  assert.deepEqual(S.nextReady(w.seq, isDone, isDone), S.nextReady(w.seq, isDone));
  assert.deepEqual(S.readyInOrder(w.seq, isDone).map((s) => (s.ordered ? s.ids[0] : sorted(s.ids))), ['B', 'C', 'F', ['U1', 'U2', 'U3']]);
  const met = new Set(['A', 'B', 'C']);
  assert.deepEqual(S.readyInOrder(w.seq, isDone, (id) => met.has(id)).map((s) => (s.ordered ? s.ids[0] : sorted(s.ids))), ['B', 'C', 'D', 'E', 'F', ['U1', 'U2', 'U3']]);
  assert.equal(S.nextReady(w.seq, () => true), null);
});

// ---------------------------------------------------------------- the dependents lists follow the sequence
test('TAB-DEPENDENTS "Unlocks" lists are in the Map order (real data) and idx.projSeq / idx.resSeq are built on first use only', () => {
  for (const [id, list] of idx.dependents) assert.deepEqual(list.map((x) => idx.seq.indexOf(x)), list.map((x) => idx.seq.indexOf(x)).sort((a, b) => a - b), id);
  assert.ok(idx.projSeq.slots.length > 0 && idx.resSeq.list.length > 0);
  for (const w of worlds().slice(0, 3)) assert.deepEqual(w.dependents.get('A'), ['B', 'C', 'H']);
});

// ---------------------------------------------------------------- the spine reads top to bottom in sequence order
test('TAB-SPINE-Y on the real canvas layout every phase reads top to bottom in sequence order: each card sits strictly below the one before it, whichever side it is on', async () => {
  const { buildLayout } = await import('../src/roadmap/canvas/layout.js');
  const cases = [{ detail: 1 }, { detail: 0 }, { detail: 3 }, { detail: 0, narrow: true }, { detail: 1, path: 'EV' }, { detail: 1, pillars: ['PM', 'AI'] }];
  for (const opts of cases) {
    const lay = buildLayout(idx, { currentPhase: 1, ...opts });
    const y = new Map(lay.nodes.filter((n) => n.type === 'comp').map((n) => [n.id, n.position.y]));
    const expected = T.pathItems(idx, { path: opts.path || 'all', pillars: opts.pillars || [] });
    for (const g of [...new Set(expected.map((i) => i.phase))]) {
      const order = expected.filter((i) => i.phase === g).map((i) => i.id);
      assert.ok(order.every((id) => y.has(id)), `phase ${g}: every card is drawn`);
      for (let i = 1; i < order.length; i++) assert.ok(y.get(order[i]) > y.get(order[i - 1]), `${JSON.stringify(opts)} phase ${g}: ${order[i]} (y ${y.get(order[i])}) is not below ${order[i - 1]} (y ${y.get(order[i - 1])})`);
    }
    // sides still alternate by sequence index (a filter never moves a card across)
    for (const n of lay.nodes.filter((x) => x.type === 'comp')) assert.equal(n.data.side, T.spineSide(idx, n.id));
  }
});
