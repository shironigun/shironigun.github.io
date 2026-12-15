// Regression tests for prerequisite enforcement (his decision, 11 Dec 2026: no grandfathering).
// Run: npm test   (node --import ./scripts/lib/resolve-hook.mjs --test scripts/)
// The tests use the same functions the screens call; progress lives in memory only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mergeLadder } from '../src/roadmap/ladder.js';
import * as L from '../src/roadmap/logic.js';
import * as T from '../src/roadmap/tabModel.js';
import { sanitize } from '../src/roadmap/store.js';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const cur = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), read('practice.json')).curriculum;
const idx = L.indexCurriculum(cur);
const fixture = JSON.parse(fs.readFileSync(new URL('./fixtures/inconsistent-progress.json', import.meta.url), 'utf8'));

const clean = () => sanitize(null, cur);
const readyIds = (p) => T.nextUp(idx, p).ready.flatMap((s) => s.ids); // every ready competency: what Next up chooses from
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
  assert.equal(readyIds(withStatus(clean(), ['AI-01', 'AI-02', 'AI-03', 'AI-06'])).includes('AI-31'), false, 'Next up never offers a locked AI-31');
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
  L.pillarProgress(idx, once); L.currentPhase(idx, once); T.nextUp(idx, once);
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

test('T14 a new learner is offered the Batch 1 starting points plus the two the 40 downgrades open (GV-03, PM-05)', () => {
  assert.deepEqual(readyIds(clean()).sort(), ['AI-01', 'AI-08', 'EV-01', 'GV-01', 'GV-03', 'PM-01', 'PM-05', 'SF-02', 'SF-04', 'SF-05', 'SF-08']);
});

test('T15 held items count for nothing in progress figures, and are tallied separately', () => {
  const p = sanitize(fixture, cur);
  const all = L.pillarProgress(idx, p);
  assert.equal(all.demonstrated, 1, 'only AI-01 is validly demonstrated');
  assert.ok(all.held >= 3, 'AI-31, AI-20 and EV-07 are held');
  assert.equal(L.effectivelyDemonstrated(idx, p, 'EV-07'), false, 'EV-07 sits on held AI-20');
  assert.equal(L.currentPhase(idx, p), 1);
});

// ---------------- Projects map (11 Dec 2026) ----------------
test('P1 the next project follows effective completion, never stored status alone', () => {
  assert.deepEqual(L.nextProject(idx, clean()), { id: 'P1', ready: false }, 'a new learner: P1 is the next checkpoint, not yet open');
  const ready = withStatus(clean(), chain('P1').filter((x) => idx.byId.has(x)));
  assert.deepEqual(L.nextProject(idx, ready), { id: 'P1', ready: true });
  const p1done = deliver(ready, ['P1']);
  assert.equal(L.projectState(idx, p1done, 'P1'), 'counts');
  assert.equal(L.nextProject(idx, p1done).id, 'P2', 'a counting project is never next');
  const held = sanitize(fixture, cur); // P1 delivered before AI-31: held
  assert.equal(L.projectState(idx, held, 'P1'), 'held');
  assert.deepEqual(L.nextProject(idx, held), { id: 'P1', ready: false }, 'a held project stays next');
  const p2open = withStatus(clean(), chain('P2').filter((x) => idx.byId.has(x)));
  assert.equal(L.projectState(idx, p2open, 'P1'), 'locked', 'P2 does not need AI-31, so P1 can still be locked');
  assert.deepEqual(L.nextProject(idx, p2open), { id: 'P2', ready: true }, 'a project you can start comes before an earlier locked one');
  const onlyP2 = deliver(withStatus(clean(), [...chain('P1'), ...chain('P2')].filter((x) => idx.byId.has(x))), ['P1']);
  assert.equal(L.projectState(idx, onlyP2, 'P1'), 'counts');
  assert.deepEqual(L.nextProject(idx, onlyP2), { id: 'P2', ready: true });
});

test('P2 project states: ready, active, locked, held and counts', () => {
  const ready = withStatus(clean(), chain('P1').filter((x) => idx.byId.has(x)));
  assert.equal(L.projectState(idx, clean(), 'P1'), 'locked');
  assert.equal(L.projectState(idx, ready, 'P1'), 'ready');
  const active = structuredClone(ready); active.projects.P1 = { status: 'in-progress', deliverables: {}, link: '', validatedBy: '' };
  assert.equal(L.projectState(idx, active, 'P1'), 'active');
});
// The projects map layout (canvas/layout.js) imports JSX, so its checks run in the browser audit, not here.

// ---------------- Projects views share one model (11 Dec 2026) ----------------
test('P4 both Projects views read one model: same states, one next project, sequence unchanged and P4 in phase 5', () => {
  for (const p of [clean(), sanitize(fixture, cur), withStatus(clean(), chain('P2').filter((x) => idx.byId.has(x)))]) {
    // The five major projects keep their sequence; mini-projects (practice.json) follow them, and the Projects views
    // draw only the majors as stations (Plan A, D6), so this test looks at the majors.
    const all = L.projectViews(idx, p);
    const views = all.filter((v) => v.kind === 'major');
    assert.deepEqual(all.map((v) => v.id), ['P1', 'P2', 'P3', 'P4', 'P5', ...all.filter((v) => v.kind === 'mini').map((v) => v.id)], 'mini-projects come after the majors');
    assert.deepEqual(views.map((v) => v.id), ['P1', 'P2', 'P3', 'P4', 'P5'], 'sequence');
    assert.deepEqual(views.map((v) => v.phase), [2, 3, 4, 5, 6], 'phases (P4 moved from 4 to 5 in Batch 2)');
    for (const v of views) assert.equal(v.state, L.projectState(idx, p, v.id), `${v.id} state comes from the shared logic`);
    const next = L.nextProject(idx, p);
    assert.deepEqual(views.filter((v) => v.isNext).map((v) => v.id), next ? [next.id] : [], 'exactly one next project');
    for (const v of views) assert.equal(v.column, L.projectColumn(v.state));
  }
});

test('P5 held projects sit under Delivered but never count; stored delivery is kept', () => {
  const p = sanitize(fixture, cur);
  const v = L.projectViews(idx, p).find((x) => x.id === 'P1');
  assert.equal(v.state, 'held');
  assert.equal(v.column, 'delivered');
  assert.equal(v.status, 'delivered', 'the stored record is shown, not changed');
  assert.equal(L.satisfied(idx, p, 'P1'), false, 'and it does not count');
  assert.deepEqual(v.missingCompetencies, ['AI-31'], 'what it waits on');
  assert.deepEqual(L.PROJECT_COLUMNS, ['locked', 'ready', 'active', 'delivered']);
  assert.equal(L.projectColumn('counts'), 'delivered');
  assert.equal(L.projectColumn('locked'), 'locked');
});

test('P6 the views draw only the real project dependencies', () => {
  // Between the five major projects (a mini-project's own prerequisites are not drawn on the line; Plan A, D6).
  const major = new Set(idx.projects.filter((p) => p.kind === 'major').map((p) => p.id));
  assert.deepEqual(L.projectDependencies(idx).filter((e) => major.has(e.from) && major.has(e.to)).map((e) => `${e.from}>${e.to}`).sort(), ['P2>P4', 'P2>P5', 'P3>P5', 'P4>P5']);
  assert.ok(!idx.projById.get('P2').prereqs.includes('P1'), 'P2 does not depend on P1, so the line must not draw it');
  assert.ok(!idx.projById.get('P3').prereqs.includes('P2'), 'nor P3 on P2');
});

test('P7 weekly activity comes only from logged sessions', () => {
  const p = clean();
  assert.ok(L.weeklyHistory(p, 18, new Date('2026-12-11T12:00:00')).every((w) => w.minutes === 0), 'no sessions, no activity');
  p.sessions = [{ id: 'a', date: '2026-12-08', minutes: 45, ref: 'AI-01' }, { id: 'b', date: '2026-12-10', minutes: 30, ref: 'P1' }, { id: 'c', date: '2026-11-03', minutes: 60, ref: 'AI-02' }];
  const weeks = L.weeklyHistory(p, 18, new Date('2026-12-11T12:00:00'));
  assert.equal(weeks.length, 18);
  assert.equal(weeks.at(-1).minutes, 75, 'this week: both sessions');
  assert.equal(weeks.reduce((a, w) => a + w.minutes, 0), 135, 'nothing invented, nothing lost');
});

test('P8 the activity graph covers a year, day by day, from logged sessions only', () => {
  const now = new Date('2026-12-11T12:00:00'); // a Friday
  const p = clean();
  const empty = L.dailyHistory(p, 53, now);
  assert.equal(empty.length, 53);
  assert.ok(empty.every((w) => w.length === 7));
  assert.ok(empty.flat().every((d) => d.minutes === 0 && d.sessions === 0), 'no sessions, no activity');
  assert.equal(empty[0][0].date, '2025-12-08', 'starts on the Monday 52 weeks before this week');
  assert.equal(empty.at(-1)[4].date, '2026-12-11', 'today is Friday of the last week');
  assert.ok(empty.at(-1)[5].future && empty.at(-1)[6].future && !empty.at(-1)[4].future, 'later days are marked future');
  p.sessions = [
    { id: 'a', date: '2026-12-11', minutes: 45, ref: 'AI-01' },
    { id: 'b', date: '2026-12-11', minutes: 30, ref: 'P1' },
    { id: 'c', date: '2026-06-21', minutes: 124, ref: 'AI-02' },
    { id: 'd', date: '2024-01-01', minutes: 60, ref: 'AI-02' },
  ];
  const days = L.dailyHistory(p, 53, now).flat();
  assert.deepEqual(days.find((d) => d.date === '2026-12-11'), { date: '2026-12-11', minutes: 75, sessions: 2, future: false });
  assert.equal(days.find((d) => d.date === '2026-06-21').minutes, 124);
  assert.equal(days.reduce((a, d) => a + d.minutes, 0), 199, 'only the last year counts; nothing invented');
});

test('P9 the overview funnel counts how far competencies got, and never invents progress', () => {
  const p = clean();
  const f = L.stepFunnel(idx, p);
  assert.deepEqual(f.map((x) => x.name), L.FUNNEL_STEPS);
  assert.ok(f[0].count > 0 && f[0].count < idx.competencies.length, 'some are unlocked at the start, not all');
  assert.ok(f.slice(1).every((x) => x.count === 0), 'no progress, no steps');
  const q = withStatus(p, ['SF-01'], 'exercise-done');
  const g = L.stepFunnel(idx, q);
  assert.equal(g[2].count, 1, 'an exercise done counts at Exercise');
  assert.equal(g[5].count, 0, 'and not as Demonstrated');
  assert.equal(L.stepFunnel(idx, fixture)[5].count, L.pillarProgress(idx, fixture).demonstrated, 'the last step matches the Demonstrated figure everywhere else');
});

test('P10 demonstrated history is cumulative and only counts demonstrated or validated work', () => {
  const now = new Date('2026-12-11T12:00:00');
  const p = clean();
  assert.ok(L.demonstratedHistory(p, 12, now).every((w) => w.count === 0));
  p.comps['SF-01'] = { status: 'demonstrated', updated: '2026-11-20T10:00:00Z' };
  p.comps['SF-02'] = { status: 'validated', updated: '2026-12-09T10:00:00Z' };
  p.comps['SF-03'] = { status: 'exercise-done', updated: '2026-12-09T10:00:00Z' };
  const h = L.demonstratedHistory(p, 12, now);
  assert.equal(h.length, 12);
  assert.equal(h.at(-1).count, 2, 'this week: both');
  assert.equal(h.at(-2).count, 1, 'last week: only the November one');
  assert.ok(h.every((w, i) => i === 0 || w.count >= h[i - 1].count), 'never goes down');
});

test('P11 view preferences survive a reload: the docked zoom bar and the rung view', () => {
  const p = clean();
  assert.equal(p.prefs.zoomDock, false);
  assert.equal(p.prefs.rungView, 'map');
  const saved = { ...p, prefs: { ...p.prefs, zoomDock: true, rungView: 'list' } };
  const back = sanitize(JSON.parse(JSON.stringify(saved)), cur);
  assert.equal(back.prefs.zoomDock, true);
  assert.equal(back.prefs.rungView, 'list');
  const junk = sanitize({ ...saved, prefs: { zoomDock: 'yes', rungView: 'grid' } }, cur);
  assert.equal(junk.prefs.zoomDock, false, 'only a real true docks it');
  assert.equal(junk.prefs.rungView, 'map');
});
