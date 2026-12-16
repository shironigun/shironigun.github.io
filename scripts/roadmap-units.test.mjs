// Batch 4: learning-unit completion. Unit ticks, Learn = START + PRACTISE, legacy whole-resource ticks that never spread, the guard that
// no screen reads a resource tick directly, sync/backup round trips and the status limits. Run: npm test. In memory only.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const storage = new Map(); const listeners = [];
globalThis.localStorage = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => storage.set(k, String(v)), removeItem: (k) => storage.delete(k) };
globalThis.window = { addEventListener: (type, fn) => { if (type === 'storage') listeners.push(fn); } };
mock.timers.enable({ apis: ['setTimeout'] });

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const M = await import('../src/roadmap/model.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const practice = rd('src/content/roadmap/practice.json');
const cur = learnerCurriculum(mergeLadder(rd('src/content/roadmap/curriculum.json'), rd('src/content/roadmap/ladder.json'), rd('src/content/roadmap/overrides.json'), practice).curriculum, practice);
const idx = L.indexCurriculum(cur);
const KEY = 'roadmap-progress';
const clone = (x) => structuredClone(x);
const json = (x) => JSON.stringify(x);
const blank = () => { const p = S.sanitize(null, cur); p.resources = {}; p.units = {}; p.comps = {}; return p; };
const comp = (id) => idx.byId.get(id);
const need = (id) => M.learnUnitsOf(comp(id)).map((u) => u.unit);
const tick = (p, unit, on = true) => { const d = clone(p); L.tickUnit(idx, d, unit, on); return d; };
const tickAll = (p, units) => units.reduce((acc, u) => tick(acc, u), p);
const resOf = (unit) => idx.resById.get(unit.split('#')[0]);
const done = (p, unit) => M.unitDoneFor(p, unit, resOf(unit));
const steps = (p, id) => L.stepsOf(idx, p, id);

// ------------------------------------------------------------ independence
test('U-INDEP the Seeing Theory sections of SF-01 tick independently, and the resource reports "N of M"', () => {
  const st = idx.resById.get('seeing-theory'); const N = st.sections.length; assert.ok(N >= 3, 'SF-01 places three of its sections');
  let p = tick(blank(), 'seeing-theory#sampling-and-clt');
  assert.deepEqual(Object.keys(p.units), ['seeing-theory#sampling-and-clt']);
  assert.equal(done(p, 'seeing-theory#sampling-and-clt'), true);
  assert.equal(done(p, 'seeing-theory#probability-and-large-numbers'), false);
  assert.equal(done(p, 'seeing-theory#confidence-intervals'), false);
  assert.deepEqual(M.resourceProgress(p, st), { done: 1, total: N });
  assert.equal(M.resourceDone(p, st), false);
  assert.equal(steps(p, 'SF-01').learnDone, 1); assert.equal(steps(p, 'SF-01').learnTotal, 6); assert.equal(steps(p, 'SF-01').done[0], false);
  p = tick(p, 'seeing-theory#sampling-and-clt', false);
  assert.deepEqual(p.units, {}); assert.deepEqual(M.resourceProgress(p, st), { done: 0, total: st.sections.length });
  p = tickAll(blank(), st.sections.map((s) => `seeing-theory#${s.key}`));
  assert.equal(M.resourceDone(p, st), true);
});

// ------------------------------------------------------------ Learn = START + PRACTISE
test('U-LEARN Learn is every START and PRACTISE unit of the competency, and nothing else', () => {
  const all = need('SF-01'); assert.equal(all.length, 6);
  assert.equal(M.placementPosition({ position: 'START' }), 'START');
  const ex = steps(tickAll(blank(), all), 'SF-01'); assert.equal(ex.done[0], true); assert.equal(ex.learnDone, 6);
  for (const skip of all) assert.equal(steps(tickAll(blank(), all.filter((u) => u !== skip)), 'SF-01').done[0], false, `without ${skip}`);
  const optional = comp('SF-01').learn.filter((l) => ['DEEPEN', 'REFERENCE'].includes(l.position)).map(M.unitId);
  assert.ok(optional.length >= 3);
  const onlyOptional = steps(tickAll(blank(), optional), 'SF-01');
  assert.equal(onlyOptional.done[0], false); assert.equal(onlyOptional.learnDone, 0);
  assert.equal(steps(tickAll(blank(), [...all.slice(0, 5), ...optional]), 'SF-01').done[0], false, 'optional ticks never stand in for a missing PRACTISE');
});

test('U-LEARN all four positions are shown; only START and PRACTISE count (a competency with no PRACTISE completes on START)', () => {
  assert.deepEqual([...new Set(comp('SF-01').learn.map((l) => l.position))], ['START', 'PRACTISE', 'DEEPEN', 'REFERENCE']);
  const none = idx.competencies.find((c) => !c.leadership && !c.learn.some((l) => l.position === 'PRACTISE'));
  assert.ok(none, 'three competencies have no PRACTISE');
  const units = need(none.id); assert.equal(units.length, 1);
  assert.equal(steps(tick(blank(), units[0]), none.id).done[0], true);
  // an entry from before Batch 2 has no position: only core counts, as before
  assert.deepEqual(M.learnUnitsOf({ learn: [{ res: 'a', tier: 'core' }, { res: 'b', tier: 'recommended' }, { res: 'c', tier: 'reference' }] }).map((u) => u.unit), ['a']);
  const ld = idx.competencies.find((c) => c.leadership); assert.ok(need(ld.id).length >= 1);
});

test('U-LEARN a unit counts for Learn only where it is START or PRACTISE in THAT competency (shared, mixed-position units)', () => {
  const where = new Map();
  for (const c of idx.competencies) for (const l of c.learn) { const u = M.unitId(l); (where.get(u) || where.set(u, []).get(u)).push([c.id, l.position]); }
  const mixed = [...where].find(([, v]) => v.some(([, p]) => ['START', 'PRACTISE'].includes(p)) && v.some(([, p]) => ['DEEPEN', 'REFERENCE'].includes(p)));
  assert.ok(mixed, 'a shared unit that is START or PRACTISE in one competency and DEEPEN or REFERENCE in another');
  const [unit, list] = mixed; const req = list.find(([, p]) => ['START', 'PRACTISE'].includes(p))[0]; const opt = list.find(([, p]) => ['DEEPEN', 'REFERENCE'].includes(p))[0];
  assert.notEqual(req, opt);
  assert.ok(need(req).includes(unit)); assert.ok(!need(opt).includes(unit));
  const p = tick(blank(), unit);
  assert.equal(done(p, unit), true, 'one identity, one state');
  assert.equal(steps(p, req).learnDone, 1);
  assert.equal(steps(p, opt).learnDone, 0, 'it does not count where it is only optional');
  assert.equal(steps(p, opt).learnTotal, need(opt).length, 'and it is never part of the total there');
  assert.equal(steps(tickAll(blank(), need(opt)), opt).done[0], true, 'it never blocks the competency where it is optional');
});

test('U-LEARN a unit that is required in two competencies updates both, including their stored status', () => {
  const where = new Map();
  for (const c of idx.competencies) for (const u of M.learnUnitsOf(c)) (where.get(u.unit) || where.set(u.unit, []).get(u.unit)).push(c.id);
  const [unit, [a, b]] = [...where].find(([, v]) => v.length >= 2);
  const p = tickAll(tickAll(blank(), need(a)), need(b));
  assert.equal(steps(p, a).done[0], true); assert.equal(steps(p, b).done[0], true);
  assert.equal(p.comps[a].status, 'resources-done'); assert.equal(p.comps[b].status, 'resources-done');
  const q = tick(tickAll(blank(), need(a).filter((u) => u !== unit)), unit); // the last unit of A is the shared one, ticked "from" A or B alike
  assert.equal(steps(q, a).done[0], true); assert.equal(q.comps[a].status, 'resources-done');
  assert.equal(tick(q, unit, false).comps[a].status, 'resources-done', 'un-ticking a unit never lowers a status that was reached');
});

// ------------------------------------------------------------ Learn step versus the unit count
test('U-NOTE learnDone counts units only: a Learn step complete by `learned` or by an old status is never inflated, and says so', () => {
  const learned = blank(); learned.comps['SF-01'] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: true };
  const s = steps(learned, 'SF-01'); assert.equal(s.done[0], true); assert.equal(s.learnDone, 0); assert.equal(s.learnTotal, 6); assert.equal(s.unitsComplete, false);
  assert.match(L.learnNote(s), /^Previously recorded as complete; 6 of 6 learning units remain unticked\.$/);
  const partial = tick(learned, need('SF-01')[1]); assert.match(L.learnNote(steps(partial, 'SF-01')), /5 of 6 learning units remain unticked/);
  assert.equal(steps(partial, 'SF-01').learnDone, 1, 'a partial count never reads as full');
  const old = blank(); old.comps['SF-01'] = { status: 'resources-done', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false };
  assert.equal(steps(old, 'SF-01').done[0], true); assert.equal(steps(old, 'SF-01').learnDone, 0); assert.ok(L.learnNote(steps(old, 'SF-01')));
  const full = tickAll(blank(), need('SF-01'));
  assert.equal(L.learnNote(steps(full, 'SF-01')), null, 'a really complete step has no note');
  assert.equal(L.learnNote(steps(blank(), 'SF-01')), null, 'nothing done, nothing to explain');
  assert.equal(steps(full, 'SF-01').learnDone, steps(full, 'SF-01').learnTotal, 'and a full count reads as full');
});

// SF-05 on the committed data, written out by hand (curriculum.json): START google-pair-guidebook#core-chapters, PRACTISE anthropic-academy-ai-fluency,
// hax-design-library#guidelines-and-pattern-filters, hax-playbook; DEEPEN and REFERENCE never count.
const SF05 = ['google-pair-guidebook#core-chapters', 'anthropic-academy-ai-fluency', 'hax-design-library#guidelines-and-pattern-filters', 'hax-playbook'];
const shuffledCur = (seed) => { let s = seed; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; const c2 = clone(cur); for (const c of c2.competencies.filter((x) => !x.leadership)) c.learn = c.learn.map((l) => [rnd(), l]).sort((x, y) => x[0] - y[0]).map((x) => x[1]); return c2; };

test('U-NEXT the next action walks a hand-written sequence: START, then each PRACTISE in order, naming the section', () => {
  let p = blank(); const seen = [];
  for (const unit of SF05) { const na = L.nextAction(idx, p, 'SF-05'); seen.push(na.res); assert.equal(na.res, unit.split('#')[0], unit); if (unit.includes('#')) assert.match(na.text, /\(.+\)$/); p = tick(p, unit); }
  assert.deepEqual(seen, ['google-pair-guidebook', 'anthropic-academy-ai-fluency', 'hax-design-library', 'hax-playbook']);
  assert.equal(L.nextAction(idx, p, 'SF-05').step, 1, 'then the exercise: the optional DEEPEN units are never asked for');
  assert.equal(L.nextAction(idx, tick(blank(), SF05[3]), 'SF-05').res, 'google-pair-guidebook', 'a later PRACTISE tick does not skip the START');
  // the same walk when the learn array is shuffled in the data: the order comes from position and order, not from the array
  const idx2 = L.indexCurriculum(shuffledCur(5)); let q = blank();
  for (const unit of SF05) { assert.equal(L.nextAction(idx2, q, 'SF-05').res, unit.split('#')[0], `shuffled: ${unit}`); q = tick(q, unit); }
  assert.deepEqual(M.learnUnitsOf(idx.byId.get('SF-05')).map((u) => u.unit), SF05);
});

test('U-ORDER Learn units and Learn-tab groups follow position band then order, never the order of the learn array', () => {
  const learn = [
    { res: 'r-ref', position: 'REFERENCE', order: 8, tier: 'reference' }, { res: 'r-p2', position: 'PRACTISE', order: 3, tier: 'recommended' },
    { res: 'r-deep', position: 'DEEPEN', order: 5, tier: 'optional', visual: true }, { res: 'r-start', position: 'START', order: 1, tier: 'core' },
    { res: 'r-p1', position: 'PRACTISE', order: 2, tier: 'recommended', section: 'two' }, { res: 'r-p1', position: 'PRACTISE', order: 4, tier: 'recommended', section: 'one' },
    { res: 'r-ref2', position: 'REFERENCE', order: 7, tier: 'reference' }, { res: 'r-deep2', position: 'DEEPEN', order: 6, tier: 'optional' },
  ];
  const c = { id: 'X-01', learn };
  assert.deepEqual(M.learnUnitsOf(c).map((u) => u.unit), ['r-start', 'r-p1#two', 'r-p2', 'r-p1#one']);
  assert.deepEqual(M.learnUnitsOf(c).map((u) => u.position), ['START', 'PRACTISE', 'PRACTISE', 'PRACTISE']);
  assert.deepEqual(M.learnGroups(c).map((g) => [g.position, g.items.map((l) => l.res + (l.section ? '#' + l.section : ''))]), [
    ['START', ['r-start']], ['PRACTISE', ['r-p1#two', 'r-p2', 'r-p1#one']], ['DEEPEN', ['r-deep', 'r-deep2']], ['REFERENCE', ['r-ref2', 'r-ref']]]);
  assert.equal(M.learnGroups(c).some((g) => g.position === 'VISUAL'), false, 'a visual entry is a marker on its row, not a group');
  assert.equal(M.learnGroups(c)[2].items[0].visual, true);
  // an entry from before Batch 2 (no position) is placed by its tier and only core counts
  const old = { learn: [{ res: 'o3', tier: 'reference' }, { res: 'o2', tier: 'recommended' }, { res: 'o1', tier: 'core' }] };
  assert.deepEqual(M.learnUnitsOf(old).map((u) => u.unit), ['o1']); assert.deepEqual(M.learnGroups(old).map((g) => g.position), ['START', 'DEEPEN', 'REFERENCE']);
  // the real data, with every competency's learn array shuffled: same units, same groups
  const idx2 = L.indexCurriculum(shuffledCur(11));
  // (the three leadership competencies have no `order`: for them the authored array order is the order, so they are not shuffled)
  for (const c1 of idx.competencies.filter((x) => !x.leadership)) { const c2 = idx2.byId.get(c1.id); assert.deepEqual(M.learnUnitsOf(c2), M.learnUnitsOf(c1), c1.id); assert.deepEqual(M.learnGroups(c2), M.learnGroups(c1), c1.id); }
  assert.deepEqual(M.learnUnitsOf(idx2.byId.get('SF-05')).map((u) => u.unit), SF05);
  assert.equal(L.nextAction(idx2, blank(), 'SF-05').res, 'google-pair-guidebook');
});

// ------------------------------------------------------------ legacy ticks never spread
test('U-LEGACY a whole-resource tick on a sectioned resource completes no section, no resource and no Learn step, and is reported', () => {
  const st = idx.resById.get('seeing-theory'); const p = blank(); p.resources['seeing-theory'] = true;
  for (const u of M.unitsOfResource(st)) assert.equal(done(p, u), false, u);
  assert.equal(M.resourceDone(p, st), false); assert.deepEqual(M.resourceProgress(p, st), { done: 0, total: st.sections.length });
  assert.equal(M.legacyWholeTick(p, st), true);
  assert.equal(steps(p, 'SF-01').learnDone, 0);
  assert.equal(M.unitDone(p, 'seeing-theory'), false); assert.equal(done(p, 'seeing-theory'), false, 'the whole-resource unit id of a sectioned resource is never done by the legacy tick');
  const q = tick(p, 'seeing-theory#sampling-and-clt'); assert.equal(q.resources['seeing-theory'], true, 'un-touched');
  assert.equal(tick(q, 'seeing-theory#sampling-and-clt', false).resources['seeing-theory'], true, 'un-ticking a section never touches the legacy tick');
});

test('U-LEGACY a whole tick on a resource with no sections is its single unit; un-ticking clears both records', () => {
  const r = idx.resById.get('statquest-video-index'); assert.equal(M.hasSections(r), false);
  const p = blank(); p.resources['statquest-video-index'] = true;
  assert.equal(done(p, 'statquest-video-index'), true); assert.equal(M.resourceDone(p, r), true); assert.equal(M.legacyWholeTick(p, r), false);
  assert.equal(steps(p, 'SF-01').learnDone, 1);
  const q = tick(p, 'statquest-video-index', false); assert.equal(done(q, 'statquest-video-index'), false); assert.deepEqual(q.resources, {});
  const t = tick(blank(), 'statquest-video-index'); assert.deepEqual(t.units, { 'statquest-video-index': true }); assert.deepEqual(t.resources, {});
});

test('U-LEGACY import never spreads: schema 2, 3 and 4 files keep legacy ticks where they were and complete no section', () => {
  const s3 = rd('scripts/fixtures/schema3-sectionable.json');
  const out = S.sanitize(s3, cur);
  assert.deepEqual(Object.keys(out.resources).sort(), ['3b1b-probability-lessons', 'artificial-analysis']);
  assert.deepEqual(out.units, {});
  for (const id of Object.keys(out.resources)) { const r = idx.resById.get(id); assert.equal(M.hasSections(r), true); assert.equal(M.resourceDone(out, r), false); for (const u of M.unitsOfResource(r)) assert.equal(done(out, u), false); }
  const s4 = rd('scripts/fixtures/schema4-full.json'); const o4 = S.sanitize(s4, cur);
  assert.deepEqual(o4.units, s4.units); assert.deepEqual(o4.resources, s4.resources);
  for (const f of ['schema2-full.json', 'schema3-full.json', 'schema3-all-ticked.json']) {
    const o = S.sanitize(rd(`scripts/fixtures/${f}`), cur);
    for (const r of cur.resources.filter(M.hasSections)) if (o.resources[r.id]) for (const u of M.unitsOfResource(r)) assert.equal(done(o, u), false, `${f} ${u}`);
    assert.deepEqual(o.units, {}, f);
  }
});

test('U-IDEMPOTENT repeated import, export and sanitize give the same file every time (no migration side effects)', () => {
  const rich = blank(); rich.resources = { 'seeing-theory': true, 'statquest-video-index': true, '3b1b-probability-lessons': true };
  rich.units = { 'seeing-theory#sampling-and-clt': true, 'unknown-future#a-section': true };
  const sources = [rd('scripts/fixtures/schema3-sectionable.json'), rd('scripts/fixtures/schema4-full.json'), rd('scripts/fixtures/schema3-all-ticked.json'), rich];
  for (const src of sources) {
    const once = S.sanitize(src, cur); let cycle = once;
    for (let i = 0; i < 3; i++) {
      const exported = { ...cycle, exported: '2026-12-15T10:00:00.000Z' };
      cycle = S.inspectBackup(JSON.parse(json(exported)), cur).next;
      assert.equal(json(cycle), json(once), `pass ${i}`);
      assert.equal(json(S.sanitize(JSON.parse(json(cycle)), cur)), json(once));
    }
  }
  const o = S.sanitize(rich, cur);
  assert.deepEqual(o.resources, { 'seeing-theory': true, 'statquest-video-index': true, '3b1b-probability-lessons': true }, 'legacy ticks stay exactly where they are');
  assert.deepEqual(o.units, rich.units, 'unit ticks, even for an unknown unit, are kept');
});

// ------------------------------------------------------------ done is not demonstrated
test('U-STATUS a unit tick sets nothing but units and the Learn-derived status: no exercise, criteria, evidence, topics, projects, challenges or Demonstrated', () => {
  const base = blank(); base.topics = { 'x/y': true }; base.projects = {}; base.comps['SF-02'] = { status: 'in-progress', criteria: { k: true }, evidence: 'e', notes: 'n', validatedBy: '', exercise: false, learned: false };
  const after = tickAll(base, need('SF-01'));
  for (const k of ['topics', 'projects', 'challenges', 'focus', 'sessions', 'ladder', 'prefs']) assert.deepEqual(after[k], base[k], k);
  assert.deepEqual(after.comps['SF-02'], base.comps['SF-02']);
  const e = after.comps['SF-01']; assert.equal(e.exercise, false); assert.deepEqual(e.criteria, {}); assert.equal(e.evidence, ''); assert.equal(e.status, 'resources-done');
  assert.equal(steps(after, 'SF-01').done[4], false, 'Learn done is not Demonstrated');
  assert.equal(steps(after, 'SF-01').done[1], false);
  // a competency already past Learn keeps its status through ticks and un-ticks
  const ex = blank(); ex.comps['SF-01'] = { status: 'exercise-done', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: true, learned: false };
  for (const on of [true, false]) assert.equal(tick(ex, need('SF-01')[0], on).comps['SF-01'].status, 'exercise-done');
  const demo = blank(); demo.comps['SF-01'] = { status: 'demonstrated', criteria: {}, evidence: 'e', notes: '', validatedBy: '', exercise: true, learned: false };
  assert.equal(tick(tick(demo, need('SF-01')[0]), need('SF-01')[0], false).comps['SF-01'].status, 'demonstrated');
});

test('U-STATUS enforceWrite still caps a locked competency: finishing its units reaches Learn at most', () => {
  const lockedId = idx.competencies.find((c) => L.isLocked(idx, blank(), c.id) && !c.leadership).id;
  const before = blank(); const next = tickAll(before, need(lockedId)); next.comps[lockedId] = { ...next.comps[lockedId], status: 'validated' };
  L.enforceWrite(idx, before, next);
  assert.ok(L.rank(next.comps[lockedId].status) <= L.rank('resources-done'));
});

// ------------------------------------------------------------ every read goes through the helpers
test('U-GUARD no screen or logic reads or writes a resource tick directly: only model.js (the helpers) and store.js (load and save)', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(d, e.name)] : []));
  const bad = [];
  for (const f of walk(path.join(ROOT, 'src'))) {
    const rel = path.relative(ROOT, f).replace(/\\/g, '/');
    if (['src/roadmap/model.js', 'src/roadmap/store.js'].includes(rel)) continue;
    fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => { if (/progress\.resources|\bd\.resources|\bdraft\.resources|next\.resources|state\.resources|\.resources\[/.test(line) && !/(cur|idx|curriculum|merged|learner|raw)\.resources/.test(line)) bad.push(`${rel}:${i + 1}`); });
  }
  assert.deepEqual(bad, []);
});

// ------------------------------------------------------------ the store: writes, sync, tabs
test('U-STORE a unit tick through update() persists in units, never in resources; sync, restore and a second tab keep it', () => {
  S.initStore(cur); storage.set(KEY, json(blank())); listeners.forEach((fn) => fn({ key: KEY }));
  S.update((d) => { L.tickUnit(idx, d, 'seeing-theory#confidence-intervals', true); });
  const stored = JSON.parse(storage.get(KEY));
  assert.deepEqual(stored.units, { 'seeing-theory#confidence-intervals': true }); assert.deepEqual(stored.resources, {});
  // another tab's save
  const other = clone(stored); other.units['seeing-theory#sampling-and-clt'] = true; storage.set(KEY, json(other)); listeners.forEach((fn) => fn({ key: KEY }));
  assert.deepEqual(Object.keys(S.getProgress().units).sort(), ['seeing-theory#confidence-intervals', 'seeing-theory#sampling-and-clt']);
  // a copy from GitHub, a restored backup: units survive, legacy ticks stay put
  const remote = S.sanitize({ ...other, resources: { 'seeing-theory': true }, units: { 'seeing-theory#sampling-and-clt': true } }, cur);
  S.replaceFromSync(remote);
  assert.deepEqual(S.getProgress().units, { 'seeing-theory#sampling-and-clt': true }); assert.deepEqual(S.getProgress().resources, { 'seeing-theory': true });
  assert.equal(M.resourceDone(S.getProgress(), idx.resById.get('seeing-theory')), false);
  S.applyBackup(S.sanitize(other, cur)); assert.deepEqual(S.getProgress().units, other.units);
});

test('U-STORE last writer wins: two competing writes to units lose a tick, as for every other key (documented, not merged)', () => {
  const a = tick(blank(), 'seeing-theory#sampling-and-clt'); const b = tick(blank(), 'seeing-theory#confidence-intervals');
  S.initStore(cur); S.replaceFromSync(S.sanitize(a, cur)); S.replaceFromSync(S.sanitize(b, cur));
  assert.deepEqual(S.getProgress().units, { 'seeing-theory#confidence-intervals': true }, 'the earlier device\'s tick is gone');
});
