// Regression tests for prerequisite enforcement (his decision, 11 Dec 2026: no grandfathering).
// Run: npm test   (node --import ./scripts/lib/resolve-hook.mjs --test scripts/)
// The tests use the same functions the screens call; progress lives in memory only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mergeLadder } from '../src/roadmap/ladder.js';
import * as L from '../src/roadmap/logic.js';
import { sanitize } from '../src/roadmap/store.js';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const cur = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json')).curriculum;
const idx = L.indexCurriculum(cur);
const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/inconsistent-progress.json', import.meta.url), 'utf8'));

const clean = () => sanitize(null, cur);
const node = (id) => idx.byId.get(id) || idx.projById.get(id);
const chain = (id) => { const out = []; const walk = (x) => { for (const p of node(x)?.prereqs || []) if (!out.includes(p)) { walk(p); out.push(p); } }; walk(id); return out; };
const withStatus = (p, ids, status = 'exercise-done') => { const d = structuredClone(p); for (const id of ids) d.comps[id] = { ...(d.comps[id] || {}), status }; return d; };
const deliver = (p, ids) => { const d = structuredClone(p); for (const id of ids) d.projects[id] = { status: 'delivered', deliverables: {}, link: 'x', validatedBy: '' }; return d; };
// The same write path as CompetencyDetail's edit(): apply the change, then re-derive the status.
const write = (p, id, fn) => {
  const d = structuredClone(p);
  d.comps[id] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false, ...d.comps[id] };
  fn(d.comps[id]);
  d.comps[id].status = L.derivedStatus(idx, d, id);
  return d;
};
const allCriteria = (id) => Object.fromEntries(idx.byId.get(id).criteria.map((t) => [L.textKey(t), true]));
const prepareChain = (id) => withStatus(clean(), chain(id).filter((x) => idx.byId.has(x)));

test('T1 an unlocked competency completes normally and satisfies what depends on it', () => {
  let p = clean();
  assert.equal(L.stateOf(idx, p, 'AI-01'), 'available');
  p = write(p, 'AI-01', (e) => { e.exercise = true; });
  assert.equal(p.comps['AI-01'].status, 'exercise-done');
  assert.ok(L.satisfied(idx, p, 'AI-01'));
  p = write(p, 'AI-01', (e) => { e.criteria = allCriteria('AI-01'); e.evidence = 'link'; });
  assert.equal(L.blockReason(idx, p, 'AI-01', 'demonstrated'), null);
});

test('T2 ticking the exercise of a locked competency does not complete it', () => {
  const p = write(clean(), 'AI-31', (e) => { e.exercise = true; });
  assert.ok(['not-started', 'in-progress', 'resources-done'].includes(p.comps['AI-31'].status), p.comps['AI-31'].status);
  assert.equal(L.satisfied(idx, p, 'AI-31'), false);
  assert.match(L.blockReason(idx, clean(), 'AI-31', 'exercise-done'), /Locked until/);
});

test('T3 a locked competency cannot be marked Demonstrated or validated, however its steps are ticked', () => {
  const p = write(clean(), 'AI-31', (e) => { e.exercise = true; e.criteria = allCriteria('AI-31'); e.evidence = 'link'; });
  assert.match(L.blockReason(idx, p, 'AI-31', 'demonstrated'), /Locked until/);
  assert.match(L.blockReason(idx, withStatus(clean(), ['AI-31'], 'demonstrated'), 'AI-31', 'validated'), /Locked until/);
});

test('T4 a forced Demonstrated status on a locked competency is held and counts for nothing', () => {
  const p = withStatus(clean(), ['AI-31'], 'demonstrated');
  assert.equal(L.stateOf(idx, p, 'AI-31'), 'held');
  assert.equal(L.satisfied(idx, p, 'AI-31'), false);
  assert.equal(L.effectivelyDemonstrated(idx, p, 'AI-31'), false);
  assert.ok(L.missingPrereqs(idx, p, 'P1').includes('AI-31'));
  assert.equal(p.comps['AI-31'].status, 'demonstrated', 'the stored status is untouched');
});

test('T5 an imported or externally edited backup cannot skip a lock (AI-31 done early, P1 delivered early)', () => {
  const p = sanitize(fixture, cur); // the same path as import, other tabs and page load
  assert.equal(L.stateOf(idx, p, 'AI-31'), 'held');
  assert.deepEqual(L.missingPrereqs(idx, p, 'P1'), ['AI-31']);
  assert.ok(L.isHeld(idx, p, 'P1'), 'P1 was delivered before its prerequisites: held');
  assert.equal(L.satisfied(idx, p, 'P1'), false);
  assert.equal(L.stateOf(idx, p, 'AI-20'), 'held', 'AI-20 was demonstrated before AI-17 became its prerequisite');
});

test('T6 P1 stays locked with AI-02, AI-03 and AI-06 done while AI-31 is not', () => {
  const p = withStatus(clean(), ['AI-01', 'AI-02', 'AI-03', 'AI-06']);
  assert.deepEqual(L.missingPrereqs(idx, p, 'P1'), ['AI-31']);
});

test('T7 AI-31 completes once its own chain (AI-04, AI-07, AI-08 and theirs) is done', () => {
  let p = prepareChain('AI-31');
  assert.equal(L.stateOf(idx, p, 'AI-31'), 'available');
  p = write(p, 'AI-31', (e) => { e.exercise = true; });
  assert.equal(p.comps['AI-31'].status, 'exercise-done');
  assert.ok(L.satisfied(idx, p, 'AI-31'));
});

test('T8 the legitimate chain unlocks P1, each step available only when reached', () => {
  let p = clean();
  for (const id of chain('P1')) {
    assert.equal(L.stateOf(idx, p, id), 'available', `${id} should be available when reached`);
    p = write(p, id, (e) => { e.exercise = true; });
  }
  assert.deepEqual(L.missingPrereqs(idx, p, 'P1'), []);
  assert.equal(L.recommendations(idx, withStatus(clean(), ['AI-01', 'AI-02', 'AI-03', 'AI-06']), 89).some((c) => c.id === 'AI-31'), false, 'Next up never offers a locked AI-31');
});

test('T9 a locked project cannot gain deliverables or be delivered; what is stored is kept', () => {
  const p = clean();
  const before = { status: 'in-progress', deliverables: { old: true } };
  const next = { status: 'delivered', deliverables: { old: true, added: true }, link: 'x' };
  L.guardProjectWrite(idx, p, 'P1', before, next);
  assert.deepEqual(next.deliverables, { old: true }, 'new tick refused, stored tick kept');
  assert.equal(next.status, 'in-progress', 'delivery refused');
  assert.match(L.projectLockReason(idx, p, 'P1'), /Locked until/);
  // Unlocked: the same edit goes through.
  const ready = withStatus(clean(), chain('P1'));
  const next2 = { status: 'delivered', deliverables: { a: true }, link: 'x' };
  L.guardProjectWrite(idx, ready, 'P1', { status: 'in-progress', deliverables: {} }, next2);
  assert.equal(next2.status, 'delivered');
});

test('T10 a project delivered while locked does not satisfy the projects that need it', () => {
  const p = deliver(clean(), ['P2']); // P2 delivered, its prerequisites not done
  assert.ok(L.isHeld(idx, p, 'P2'));
  assert.ok(L.missingPrereqs(idx, p, 'P4').includes('P2'));
});

test('T11 undoing an upstream step holds what is downstream; redoing it restores them, with nothing rewritten', () => {
  const full = withStatus(clean(), [...chain('P1'), 'AI-31'].filter((x) => idx.byId.has(x)));
  assert.equal(L.stateOf(idx, full, 'AI-31'), 'active');
  const undone = write(full, 'AI-08', (e) => { e.exercise = false; e.status = 'resources-done'; });
  assert.equal(L.stateOf(idx, undone, 'AI-31'), 'held');
  assert.equal(L.stateOf(idx, undone, 'AI-07'), 'held');
  assert.equal(undone.comps['AI-31'].status, 'exercise-done', 'stored status untouched');
  const redone = write(undone, 'AI-08', (e) => { e.exercise = true; });
  assert.ok(L.satisfied(idx, redone, 'AI-31'), 'counts again by itself');
});

test('T12 progress survives: sanitize is stable, every field is kept, readers never mutate, held edits never downgrade', () => {
  const once = sanitize(fixture, cur);
  const twice = sanitize(JSON.parse(JSON.stringify(once)), cur);
  assert.deepEqual(twice, once, 'round trip is stable');
  for (const [id, e] of Object.entries(fixture.comps)) {
    for (const k of ['status', 'exercise', 'evidence', 'notes', 'validatedBy', 'updated']) assert.equal(once.comps[id][k], e[k], `${id}.${k} kept`);
  }
  assert.equal(once.projects.P1.status, 'delivered');
  assert.equal(once.projects.P1.link, fixture.projects.P1.link);
  assert.deepEqual(once.sessions.map((s) => s.id), fixture.sessions.map((s) => s.id));
  assert.deepEqual(once.focus, fixture.focus);
  assert.equal(once.ladder.target, fixture.ladder.target);
  const frozen = JSON.stringify(once);
  for (const c of idx.competencies) { L.stateOf(idx, once, c.id); L.effectiveStatus(idx, once, c.id); L.nextAction(idx, once, c.id); }
  for (const x of idx.projects) L.missingPrereqs(idx, once, x.id);
  L.pillarProgress(idx, once); L.currentPhase(idx, once); L.recommendations(idx, once, 89);
  assert.equal(JSON.stringify(once), frozen, 'reading never changes stored progress');
  // A held competency that was validly Demonstrated (exercise, every criterion, evidence) keeps that status
  // through any edit: the lock never downgrades it. (A Demonstrated status with criteria missing is moved back
  // on edit by the existing rule, with a toast and Undo; that is unrelated to locks.)
  const heldDemonstrated = structuredClone(once);
  heldDemonstrated.comps['AI-20'].criteria = allCriteria('AI-20');
  assert.equal(L.stateOf(idx, heldDemonstrated, 'AI-20'), 'held');
  const edited = write(heldDemonstrated, 'AI-20', (e) => { e.notes = `${e.notes} more`; e.evidence = `${e.evidence}\nmore`; });
  assert.equal(edited.comps['AI-20'].status, 'demonstrated', 'editing a held item keeps its recorded status');
});

test('T13 every competency and project unlocks exactly when its whole chain is done, across all pillars', () => {
  for (const id of [...idx.byId.keys(), ...idx.projById.keys()]) {
    const ch = chain(id);
    const done = (list) => deliver(withStatus(clean(), list.filter((x) => idx.byId.has(x))), list.filter((x) => idx.projById.has(x)));
    assert.deepEqual(L.missingPrereqs(idx, done(ch), id), [], `${id} unlocks with its chain`);
    for (const missing of ch) {
      const without = done(ch.filter((x) => x !== missing));
      assert.ok(L.isLocked(idx, without, id), `${id} stays locked without ${missing}`);
    }
  }
});

test('T14 a new learner is offered the same starting points', () => {
  assert.deepEqual(L.recommendations(idx, clean(), 89).map((c) => c.id).sort(), ['AI-01', 'AI-08', 'EV-01', 'GV-01', 'PM-01', 'SF-02', 'SF-04', 'SF-05', 'SF-08']);
});

test('T15 held items count for nothing in progress figures, and are tallied separately', () => {
  const p = sanitize(fixture, cur);
  const all = L.pillarProgress(idx, p);
  assert.equal(all.demonstrated, 1, 'only AI-01 is validly demonstrated');
  assert.ok(all.held >= 3, 'AI-31, AI-20 and EV-07 are held');
  assert.equal(L.effectivelyDemonstrated(idx, p, 'EV-07'), false, 'EV-07 sits on held AI-20');
  assert.equal(L.currentPhase(idx, p), 1);
});
