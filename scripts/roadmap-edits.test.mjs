// Regression tests for edits, Undo, backup import and cross-tab sync (11 Dec 2026 final corrections).
// Run: npm test. The store runs against an in-memory localStorage; nothing touches a browser.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// Minimal browser stand-ins for store.js, set before it loads.
const storage = new Map();
const listeners = [];
globalThis.localStorage = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
globalThis.window = { addEventListener: (type, fn) => { if (type === 'storage') listeners.push(fn); } };
mock.timers.enable({ apis: ['setTimeout'] }); // toasts schedule timers; keep them from holding the run open

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const cur = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), read('practice.json')).curriculum;
const idx = L.indexCurriculum(cur);
const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/inconsistent-progress.json', import.meta.url), 'utf8'));
const KEY = 'roadmap-progress';
const node = (id) => idx.byId.get(id) || idx.projById.get(id);
const chain = (id) => { const out = []; const walk = (x) => { for (const p of node(x)?.prereqs || []) if (!out.includes(p)) { walk(p); out.push(p); } }; walk(id); return out; };
const allDeliverables = (id) => Object.fromEntries(idx.projById.get(id).deliverables.map((t) => [L.textKey(t), true]));
const allCriteria = (id) => Object.fromEntries(idx.byId.get(id).criteria.map((t) => [L.textKey(t), true]));

// The same write paths as ProjectDetail.edit() and CompetencyDetail.edit(), on a copy of progress.
const projectEdit = (progress, id, fn) => {
  const d = structuredClone(progress);
  d.projects[id] = { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...d.projects[id] };
  const x = d.projects[id];
  const before = { status: x.status, deliverables: { ...x.deliverables } };
  fn(x);
  const { downgraded } = L.projectAfterEdit(idx, progress, id, before, x);
  return { d, downgraded };
};
const compEdit = (progress, id, fn) => {
  const d = structuredClone(progress);
  d.comps[id] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false, ...d.comps[id] };
  fn(d.comps[id]);
  d.comps[id].status = L.statusAfterEdit(idx, progress, d, id);
  return d;
};
const base = () => S.sanitize(fixture, cur); // AI-31, AI-20, EV-07 held; P1 delivered and held
// A second held project with every deliverable ticked: P2 delivered while its prerequisites are not done.
const withHeldP2 = () => { const d = base(); d.projects.P2 = { status: 'delivered', deliverables: allDeliverables('P2'), link: 'https://p2', validatedBy: '' }; return d; };
const chainDone = (ids) => { const d = S.sanitize(null, cur); for (const id of ids.filter((x) => idx.byId.has(x))) d.comps[id] = { status: 'exercise-done', exercise: true, criteria: {}, evidence: '', notes: '', validatedBy: '', learned: false, updated: '' }; return d; };

// ---------------- Projects ----------------
test('F1 editing a held project link keeps its stored status (P1 and P2)', () => {
  for (const [p, id] of [[base(), 'P1'], [withHeldP2(), 'P2']]) {
    assert.ok(L.isHeld(idx, p, id), `${id} is held`);
    const { d, downgraded } = projectEdit(p, id, (x) => { x.link = `${x.link}#edited`; });
    assert.equal(d.projects[id].status, 'delivered', `${id} stays delivered`);
    assert.equal(downgraded, false);
    assert.equal(d.projects[id].link, `${p.projects[id].link}#edited`);
    assert.ok(L.isHeld(idx, d, id), `${id} still held: effective completion still follows the chain`);
  }
});

test('F1 other metadata edits (clearing the link) never change project status', () => {
  const { d, downgraded } = projectEdit(withHeldP2(), 'P2', (x) => { x.link = ''; });
  assert.equal(d.projects.P2.status, 'delivered');
  assert.equal(downgraded, false);
});

test('F1 unticking a deliverable on a held project moves it back, and reports it for the toast and Undo', () => {
  const p = withHeldP2();
  const k = Object.keys(p.projects.P2.deliverables)[0];
  const { d, downgraded } = projectEdit(p, 'P2', (x) => { delete x.deliverables[k]; });
  assert.equal(d.projects.P2.status, 'in-progress');
  assert.equal(downgraded, true);
  assert.equal(Object.keys(d.projects.P2.deliverables).length, Object.keys(p.projects.P2.deliverables).length - 1, 'only that tick removed');
});

test('F1 explicit completion changes on an unlocked project still work', () => {
  let p = chainDone(chain('P1'));
  assert.deepEqual(L.missingPrereqs(idx, p, 'P1'), []);
  ({ d: p } = projectEdit(p, 'P1', (x) => { x.deliverables = allDeliverables('P1'); x.link = 'https://p1'; }));
  assert.equal(p.projects.P1.status, 'in-progress', 'ticking deliverables starts it');
  ({ d: p } = projectEdit(p, 'P1', (x) => { x.status = 'delivered'; }));
  assert.equal(p.projects.P1.status, 'delivered', 'Mark as Delivered');
  assert.ok(L.satisfied(idx, p, 'P1'));
  const r = projectEdit(p, 'P1', (x) => { x.deliverables = {}; });
  assert.equal(r.d.projects.P1.status, 'in-progress');
  assert.equal(r.downgraded, true);
});

test('F1 a locked project still cannot gain ticks or delivery through any edit', () => {
  const { d } = projectEdit(S.sanitize(null, cur), 'P2', (x) => { x.deliverables = allDeliverables('P2'); x.link = 'x'; x.status = 'delivered'; });
  assert.deepEqual(d.projects.P2.deliverables, {});
  assert.notEqual(d.projects.P2.status, 'delivered');
});

test('Undo after a legitimate downgrade restores the project exactly (real store)', () => {
  const p = chainDone(chain('P1'));
  p.projects.P1 = { status: 'delivered', deliverables: allDeliverables('P1'), link: 'https://p1', validatedBy: '' };
  storage.set(KEY, JSON.stringify(p));
  S.initStore(cur);
  listeners.forEach((fn) => fn({ key: KEY })); // load the seeded progress
  let snapshot;
  S.update((d) => { snapshot = structuredClone(d.projects.P1); });
  const k = Object.keys(snapshot.deliverables)[0];
  let opts = {};
  S.update((d) => {
    const x = d.projects.P1; const before = { status: x.status, deliverables: { ...x.deliverables } };
    delete x.deliverables[k];
    if (L.projectAfterEdit(idx, d, 'P1', before, x).downgraded) opts = { toast: 'Moved back', undo: true };
  }, { undo: true });
  assert.equal(JSON.parse(storage.get(KEY)).projects.P1.status, 'in-progress');
  assert.equal(opts.undo, true, 'the downgrade asks for Undo');
  S.undo();
  assert.deepEqual(JSON.parse(storage.get(KEY)).projects.P1, snapshot, 'Undo puts it back exactly');
});

// ---------------- Competencies ----------------
test('F2 editing evidence on a held competency keeps its stored status (AI-20, EV-07)', () => {
  const p = base();
  for (const id of ['AI-20', 'EV-07']) {
    assert.equal(L.stateOf(idx, p, id), 'held', `${id} is held`);
    const d = compEdit(p, id, (e) => { e.evidence = `${e.evidence}\nmore`; });
    assert.equal(d.comps[id].status, p.comps[id].status, `${id} keeps ${p.comps[id].status}`);
    assert.equal(L.stateOf(idx, d, id), 'held', `${id} still held`);
    assert.equal(L.effectivelyDemonstrated(idx, d, id), false, 'still counts for nothing');
  }
});

test('F2 editing notes on a held competency keeps its stored status', () => {
  const p = base();
  const d = compEdit(p, 'AI-31', (e) => { e.notes = 'new note'; });
  assert.equal(d.comps['AI-31'].status, p.comps['AI-31'].status);
  assert.equal(d.comps['AI-31'].notes, 'new note');
});

test('F2 an edit unrelated to a requirement never rewrites a stored completion', () => {
  const p = base(); // AI-01 demonstrated, but its criteria are not all ticked in this history
  const d = compEdit(p, 'AI-01', (e) => { e.learned = !e.learned; e.evidence = `${e.evidence} v2`; });
  assert.equal(d.comps['AI-01'].status, 'demonstrated');
});

test('F2 genuine removals still move a status back (untick exercise, untick criterion, clear evidence)', () => {
  const p = base();
  assert.equal(compEdit(p, 'AI-31', (e) => { e.exercise = false; e.status = 'resources-done'; }).comps['AI-31'].status, 'resources-done');
  const ready = structuredClone(p);
  ready.comps['AI-01'].criteria = allCriteria('AI-01');
  const k = Object.keys(ready.comps['AI-01'].criteria)[0];
  assert.equal(compEdit(ready, 'AI-01', (e) => { delete e.criteria[k]; }).comps['AI-01'].status, 'exercise-done');
  assert.equal(compEdit(ready, 'AI-01', (e) => { e.evidence = ''; }).comps['AI-01'].status, 'exercise-done');
});

test('F2 a locked competency still cannot be completed through an edit', () => {
  const d = compEdit(S.sanitize(null, cur), 'AI-31', (e) => { e.exercise = true; e.criteria = allCriteria('AI-31'); e.evidence = 'x'; });
  assert.ok(L.rank(d.comps['AI-31'].status) < L.rank('exercise-done'));
});

// ---------------- Import ----------------
test('F3 restore summary separates recorded, counting and waiting, from the shared logic', () => {
  const { summary, next } = S.inspectBackup(fixture, cur);
  assert.equal(summary.recorded, 3, 'AI-01, AI-20, EV-07 recorded as demonstrated or validated');
  assert.equal(summary.counting, 1, 'only AI-01 counts');
  assert.equal(summary.counting, L.pillarProgress(idx, next).demonstrated, 'same figure as the toolbar');
  assert.equal(summary.waiting, L.pillarProgress(idx, next).held, 'same held figure as the toolbar');
  assert.equal(summary.waiting, 3);
  assert.deepEqual([summary.projectsRecorded, summary.projectsCounting, summary.projectsWaiting], [1, 0, 1]);
});

test('Import: a valid backup passes with nothing reported as ignored', () => {
  const clean = S.sanitize(fixture, cur);
  const { next, summary } = S.inspectBackup(JSON.parse(JSON.stringify({ ...clean, exported: '2026-12-11T00:00:00.000Z' })), cur);
  assert.deepEqual(summary.notes, []);
  assert.deepEqual(next, clean);
});

test('Import: malformed backups are rejected with a clear reason and the active progress is untouched', async () => {
  storage.set(KEY, JSON.stringify(S.sanitize(fixture, cur)));
  listeners.forEach((fn) => fn({ key: KEY }));
  const before = storage.get(KEY);
  const bad = [
    ['not json {', /not valid JSON/],
    ['[]', /not a roadmap backup/],
    ['{"comps": []}', /not a roadmap backup/],
    ['{"projects": {}}', /not a roadmap backup/],
    ['{"comps": {}, "sessions": {"a": 1}}', /"sessions" is not a list/],
    ['{"comps": {}, "projects": [1, 2]}', /"projects" is not in the expected shape/],
    ['{"comps": {}, "schema": 99}', /newer version/],
    ['null', /not a roadmap backup/],
  ];
  for (const [text, why] of bad) await assert.rejects(S.readBackup({ text: async () => text }), why, text);
  assert.equal(storage.get(KEY), before, 'nothing applied');
});

test('Import: unknown IDs and invalid statuses are handled safely and reported', () => {
  const raw = {
    comps: { 'AI-01': { status: 'finished', notes: 'kept' }, 'ZZ-99': { status: 'demonstrated', notes: 'old' }, 'AI-02': 'garbage' },
    projects: { P1: { status: 'shipped', link: 'x' }, P9: { status: 'delivered' }, 'no-such-project': { status: 'delivered' } },
    resources: { 'no-such': true }, sessions: [{ id: 's', date: '2026-01-01', minutes: 30, ref: 'ZZ-99' }],
  };
  const { next, summary } = S.inspectBackup(raw, cur);
  assert.equal(next.comps['AI-01'].status, 'not-started');
  assert.equal(next.comps['AI-01'].notes, 'kept');
  assert.equal(next.archived['ZZ-99'].notes, 'old', 'unknown competency kept aside');
  assert.equal(next.projects.P1.status, 'not-started');
  assert.equal(next.projects.P9, undefined);
  assert.equal(next.archived.projects.P9.status, 'delivered', 'a project-shaped id this curriculum lacks is kept aside (Task 14), not dropped');
  assert.equal(next.archived.projects['no-such-project'], undefined);
  assert.equal(next.archived.resources['no-such'], true, 'a tick of a resource this catalogue lacks is kept aside (schema 4), not dropped');
  const text = summary.notes.join(' | ');
  assert.doesNotMatch(text, /resource or topic tick/, 'a kept-aside tick is not reported as ignored');
  for (const re of [/1 competency no longer in the roadmap was kept aside/, /1 damaged competency entry/, /2 unknown statuses were reset/, /1 project that this version of the roadmap does not list was kept aside/, /1 project that is not in the roadmap was ignored/, /1 resource tick that this version of the roadmap does not list was kept aside/, /1 session/]) assert.match(text, re);
});

test('Import: export and re-import round trip is identical', () => {
  const state = S.sanitize(fixture, cur);
  const file = JSON.stringify({ ...state, exported: '2026-12-11T00:00:00.000Z' }, null, 2); // exportProgress format
  const { next } = S.inspectBackup(JSON.parse(file), cur);
  assert.deepEqual(next, state);
});

// ---------------- Existing behaviour ----------------
test('Cross-tab: progress written by another tab is re-read and held items stay held', () => {
  const other = S.sanitize(fixture, cur);
  other.comps['AI-07'] = { ...(other.comps['AI-07'] || {}), status: 'validated', exercise: true, criteria: {}, evidence: 'forced', notes: '', validatedBy: 'x', updated: '' };
  storage.set(KEY, JSON.stringify(other));
  listeners.forEach((fn) => fn({ key: KEY }));
  let seen;
  S.update((d) => { seen = structuredClone(d); });
  assert.equal(seen.comps['AI-07'].status, 'validated', 'stored value kept');
  assert.equal(L.stateOf(idx, seen, 'AI-07'), 'held');
  assert.equal(L.pillarProgress(idx, seen).demonstrated, 1);
});

test('Held recovery and upstream untick still work through the edit rule', () => {
  let p = base();
  for (const id of chain('AI-31').filter((x) => idx.byId.has(x))) p = compEdit(p, id, (e) => { e.exercise = true; });
  assert.ok(L.satisfied(idx, p, 'AI-31'), 'AI-31 counts with no re-tick');
  const un = compEdit(p, 'AI-08', (e) => { e.exercise = false; e.status = 'resources-done'; });
  assert.equal(L.stateOf(idx, un, 'AI-31'), 'held');
  assert.equal(un.comps['AI-31'].status, p.comps['AI-31'].status);
  assert.ok(L.satisfied(idx, compEdit(un, 'AI-08', (e) => { e.exercise = true; }), 'AI-31'));
});

// ---------------- Write boundary (store.update applies enforceWrite to every write) ----------------
const setStored = (p) => { S.initStore(cur); storage.set(KEY, JSON.stringify(p)); listeners.forEach((fn) => fn({ key: KEY })); };
const stored = () => JSON.parse(storage.get(KEY));
const fresh = () => S.sanitize(null, cur);

test('Boundary: a direct status rise on a locked competency is held back, whatever the write', () => {
  setStored(fresh());
  S.update((d) => { d.comps['AI-31'] = { status: 'validated', criteria: {}, exercise: true, evidence: 'x', notes: '', validatedBy: 'x', learned: false, updated: '' }; });
  assert.equal(stored().comps['AI-31'].status, 'resources-done');
  for (const s of ['exercise-done', 'demonstrated', 'validated']) {
    setStored(fresh());
    S.update((d) => { d.comps['AI-07'] = { ...(d.comps['AI-07'] || { criteria: {} }), status: s }; });
    assert.ok(L.rank(stored().comps['AI-07'].status) <= L.rank('resources-done'), `AI-07 to ${s}`);
  }
});

test('Boundary: every locked competency, raised in one write, is held back', () => {
  setStored(fresh());
  const locked = idx.competencies.filter((c) => L.isLocked(idx, fresh(), c.id)).map((c) => c.id);
  S.update((d) => { for (const id of locked) d.comps[id] = { status: 'validated', criteria: {}, exercise: true, evidence: 'x', notes: '', validatedBy: '', learned: false, updated: '' }; });
  const after = stored();
  assert.equal(locked.filter((id) => L.rank(after.comps[id].status) > L.rank('resources-done')).length, 0, `${locked.length} locked`);
});

test('Boundary: rises that lean on another refused rise in the same write are held back too', () => {
  setStored(fresh());
  S.update((d) => { for (const id of ['AI-07', 'AI-31']) d.comps[id] = { status: 'exercise-done', criteria: {}, exercise: true, evidence: '', notes: '', validatedBy: '', learned: false, updated: '' }; });
  assert.equal(stored().comps['AI-07'].status, 'resources-done');
  assert.equal(stored().comps['AI-31'].status, 'resources-done');
});

test('Boundary: a locked project cannot be delivered or validated, or gain ticks, through a direct write', () => {
  for (const s of ['delivered', 'validated']) {
    setStored(fresh());
    S.update((d) => { d.projects.P2 = { status: s, deliverables: allDeliverables('P2'), link: 'x', validatedBy: 'x' }; });
    assert.notEqual(stored().projects.P2.status, s);
    assert.deepEqual(stored().projects.P2.deliverables, {});
  }
});

test('Boundary: status rises through the edit handlers are held back', () => {
  setStored(fresh());
  // CompetencyDetail.edit with a handler that writes the status itself
  S.update((d) => { const was = structuredClone(d); d.comps['AI-31'] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false }; d.comps['AI-31'].status = 'demonstrated'; d.comps['AI-31'].status = L.statusAfterEdit(idx, was, d, 'AI-31'); });
  assert.ok(L.rank(stored().comps['AI-31'].status) <= L.rank('resources-done'));
  // markDemonstrated and "Reviewed by" style writes
  S.update((d) => { d.comps['AI-31'] = { ...d.comps['AI-31'], status: 'demonstrated' }; });
  S.update((d) => { d.comps['AI-31'].validatedBy = 'x'; d.comps['AI-31'].status = 'validated'; });
  assert.ok(L.rank(stored().comps['AI-31'].status) <= L.rank('resources-done'));
  // ProjectDetail.edit: Mark as Delivered and "Reviewed by"
  S.update((d) => { d.projects.P1 = { status: 'delivered', deliverables: {}, link: 'x', validatedBy: '' }; });
  S.update((d) => { d.projects.P1.validatedBy = 'x'; d.projects.P1.status = 'validated'; });
  assert.equal(stored().projects.P1.status, 'not-started');
});

test('Boundary: held work keeps its stored status; notes, evidence and links still save', () => {
  setStored(base());
  S.update((d) => { d.comps['AI-20'].notes = 'more'; d.comps['AI-20'].evidence = 'more'; d.projects.P1.link = 'https://new'; });
  assert.equal(stored().comps['AI-20'].status, 'demonstrated');
  assert.equal(stored().comps['AI-20'].notes, 'more');
  assert.equal(stored().projects.P1.status, 'delivered');
  assert.equal(stored().projects.P1.link, 'https://new');
  S.update((d) => { d.comps['AI-20'].status = 'validated'; d.comps['AI-31'].status = 'demonstrated'; });
  assert.equal(stored().comps['AI-20'].status, 'demonstrated', 'held AI-20 cannot rise further while locked');
  assert.equal(stored().comps['AI-31'].status, 'exercise-done', 'held AI-31 keeps exercise-done, no rise');
});

test('Boundary: legitimate rises go through once prerequisites are done, including within one write', () => {
  setStored(chainDone(chain('P1')));
  S.update((d) => { d.comps['AI-31'] = { status: 'exercise-done', criteria: {}, exercise: true, evidence: '', notes: '', validatedBy: '', learned: false, updated: '' }; });
  assert.equal(stored().comps['AI-31'].status, 'exercise-done');
  S.update((d) => { d.projects.P1 = { status: 'delivered', deliverables: allDeliverables('P1'), link: 'x', validatedBy: '' }; });
  assert.equal(stored().projects.P1.status, 'delivered');
  S.update((d) => { d.projects.P1.validatedBy = 'x'; d.projects.P1.status = 'validated'; });
  assert.equal(stored().projects.P1.status, 'validated');
  setStored(fresh()); // the whole chain in one write: each step's prerequisites are done by the end
  S.update((d) => { for (const id of [...chain('AI-31').filter((x) => idx.byId.has(x)), 'AI-31']) d.comps[id] = { status: 'exercise-done', criteria: {}, exercise: true, evidence: '', notes: '', validatedBy: '', learned: false, updated: '' }; });
  assert.ok(L.satisfied(idx, stored(), 'AI-31'));
});

test('Boundary: held work recovers by itself once prerequisites are written', () => {
  setStored(base());
  const ai31 = JSON.stringify(stored().comps['AI-31']);
  for (const id of chain('AI-31').filter((x) => idx.byId.has(x))) S.update((d) => { d.comps[id] = { status: 'exercise-done', criteria: {}, exercise: true, evidence: '', notes: '', validatedBy: '', learned: false, updated: '', ...(d.comps[id] && L.rank(d.comps[id].status) >= L.rank('exercise-done') ? d.comps[id] : {}) }; });
  assert.ok(L.satisfied(idx, stored(), 'AI-31'));
  assert.equal(JSON.stringify(stored().comps['AI-31']), ai31, 'AI-31 untouched');
  assert.deepEqual(L.missingPrereqs(idx, stored(), 'P1'), []);
});

test('Boundary: imports and other tabs keep history as held; the next write neither promotes nor lowers it', () => {
  const forced = S.sanitize(fixture, cur);
  forced.comps['GV-08'] = { status: 'validated', criteria: {}, exercise: true, evidence: 'x', notes: '', validatedBy: 'x', learned: false, updated: '' };
  forced.projects.P3 = { status: 'validated', deliverables: {}, link: 'x', validatedBy: 'x' };
  // import
  setStored(fresh());
  S.applyBackup(S.inspectBackup(forced, cur).next);
  assert.equal(stored().comps['GV-08'].status, 'validated', 'import keeps the record');
  assert.ok(L.isHeld(idx, stored(), 'GV-08') && L.isHeld(idx, stored(), 'P3'));
  S.update((d) => { d.meta.weeklyHours = 10; });
  assert.equal(stored().comps['GV-08'].status, 'validated');
  assert.equal(stored().projects.P3.status, 'validated');
  assert.equal(L.pillarProgress(idx, stored()).demonstrated, 1);
  // other tab
  setStored(forced);
  S.update((d) => { d.comps['GV-08'].notes = 'n'; d.comps['AI-07'] = { status: 'demonstrated', criteria: {}, exercise: true, evidence: '', notes: '', validatedBy: '', learned: false, updated: '' }; });
  assert.equal(stored().comps['GV-08'].status, 'validated', 'synced record kept');
  assert.ok(L.rank(stored().comps['AI-07'].status) <= L.rank('resources-done'), 'a new rise in this tab is still held back');
});

// ---------------- Mini-projects (Plan A, Task 7): the same write rules as the major projects ----------------
const withChain = (id) => {
  const d = chainDone(chain(id));
  for (const x of chain(id)) if (idx.projById.has(x)) d.projects[x] = { status: 'delivered', deliverables: allDeliverables(x), link: 'https://x', validatedBy: '' };
  return d;
};
const miniDelivered = (d, id) => { d.projects[id] = { status: 'delivered', deliverables: allDeliverables(id), link: 'https://x', validatedBy: '' }; return d; };
const tickOne = (id) => (x) => { x.deliverables[L.textKey(idx.projById.get(id).deliverables[0])] = true; x.status = 'in-progress'; };

test('E-1 with EV-07 not done, ticking an M1 deliverable is refused (edit path and write boundary)', () => {
  const p = S.sanitize(null, cur);
  assert.ok(L.isLocked(idx, p, 'M1'));
  const { d } = projectEdit(p, 'M1', tickOne('M1'));
  assert.deepEqual(d.projects.M1.deliverables, {}, 'the edit handler drops the tick');
  assert.ok(['not-started', 'in-progress'].includes(d.projects.M1.status), 'a locked project can be marked in progress, never delivered');
  setStored(p);
  S.update((x) => { x.projects.M1 = { status: 'in-progress', deliverables: { [L.textKey(idx.projById.get('M1').deliverables[0])]: true }, link: '', validatedBy: '' }; });
  assert.deepEqual(stored().projects.M1.deliverables, {}, 'the store refuses it too');
  // and once EV-07's chain is done the same tick goes through
  const ready = chainDone(chain('M1'));
  assert.deepEqual(L.missingPrereqs(idx, ready, 'M1'), []);
  assert.equal(Object.keys(projectEdit(ready, 'M1', tickOne('M1')).d.projects.M1.deliverables).length, 1);
});

test('E-2 M1 delivered, then EV-07 unticked, makes M1 held', () => {
  const p = miniDelivered(chainDone(chain('M1')), 'M1');
  assert.equal(L.projectState(idx, p, 'M1'), 'counts');
  const un = structuredClone(p);
  un.comps['EV-07'].status = 'not-started';
  un.comps['EV-07'].exercise = false;
  assert.equal(L.projectState(idx, un, 'M1'), 'held');
  assert.equal(L.isHeld(idx, un, 'M1'), true);
  assert.equal(un.projects.M1.status, 'delivered', 'the record is kept, not lowered');
});

test('E-3 the state of P5 is identical whatever M1 and M3 are', () => {
  const states = [];
  for (const mk of [
    (d) => d,
    (d) => miniDelivered(d, 'M1'),
    (d) => miniDelivered(miniDelivered(d, 'M1'), 'M3'),
    (d) => { d.projects.M3 = { status: 'in-progress', deliverables: allDeliverables('M3'), link: '', validatedBy: '' }; return d; },
  ]) {
    const base2 = chainDone(chain('P5'));
    for (const x of chain('P5')) if (idx.projById.has(x)) base2.projects[x] = { status: 'delivered', deliverables: {}, link: '', validatedBy: '' };
    const d = mk(base2);
    states.push(JSON.stringify([L.projectState(idx, d, 'P5'), L.satisfied(idx, d, 'P5'), L.isLocked(idx, d, 'P5'), L.missingPrereqs(idx, d, 'P5'), L.nextProject(idx, d)]));
  }
  assert.equal(new Set(states).size, 1, states.join('\n'));
  assert.ok(!chain('P5').some((x) => x === 'M1' || x === 'M3'), 'no mini-project is in P5\'s chain');
});

test('E-4 while kitUrl is empty an M3 deliverable tick is refused with the kit-not-ready reason, even when every prerequisite is done', () => {
  const p = withChain('M3');
  assert.deepEqual(L.missingPrereqs(idx, p, 'M3'), [], 'only the kit is missing');
  assert.equal(idx.projById.get('M3').kitUrl, '');
  assert.equal(L.projectWriteReason(idx, p, 'M3'), L.KIT_NOT_READY);
  const view = L.projectViews(idx, p).find((v) => v.id === 'M3');
  assert.equal(view.startable, false);
  assert.equal(view.startableReason, "The simulator kit is not ready yet. This mini-project can't be started.");
  const { d } = projectEdit(p, 'M3', tickOne('M3'));
  assert.deepEqual(d.projects.M3.deliverables, {});
  assert.equal(d.projects.M3.status, 'not-started');
  const direct = structuredClone(p);
  direct.projects.M3 = { status: 'delivered', deliverables: allDeliverables('M3'), link: 'https://x', validatedBy: '' };
  assert.deepEqual(L.enforceWrite(idx, p, direct), ['M3']);
  assert.deepEqual(direct.projects.M3.deliverables, {});
  assert.equal(direct.projects.M3.status, 'not-started');
  setStored(p);
  S.update((x) => { x.projects.M3 = { status: 'in-progress', deliverables: { [L.textKey(idx.projById.get('M3').deliverables[0])]: true }, link: '', validatedBy: '' }; });
  assert.deepEqual(stored().projects.M3.deliverables, {});
  assert.notEqual(L.projectState(idx, stored(), 'M3'), 'counts');
  // the link and notes stay editable; M1, which has no simulator, is not affected
  S.update((x) => { x.projects.M3 = { ...x.projects.M3, link: 'https://notes' }; });
  assert.equal(stored().projects.M3.link, 'https://notes');
  assert.equal(L.projectWriteReason(idx, withChain('M1'), 'M1'), null);
});
