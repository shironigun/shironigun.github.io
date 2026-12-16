// Batch 1 data model: learning units, the typed prerequisite records, evidence, the unit-key lock, the inventory
// and the spec baseline. Pure functions from src/roadmap/model.js against small fixtures and the real data.
// Run: npm test. Nothing here touches a browser or the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const M = await import('../src/roadmap/model.js');
const { readSpec, deriveAll, discrepancies, retiredTarget, placedIds, readPre } = await import('./lib/spec-parse.mjs');
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { runModelChecks, baselineErrors, targetPartition, readBaseLock } = await import('./roadmap-model-check.mjs');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const raw = rd('src/content/roadmap/curriculum.json');
const cur = mergeLadder(raw, rd('src/content/roadmap/ladder.json'), rd('src/content/roadmap/overrides.json'), rd('src/content/roadmap/practice.json')).curriculum;
const prereq = rd('src/content/roadmap/prerequisites.json');
const evidence = rd('src/content/roadmap/evidence.json');
const lock = rd('src/content/roadmap/unit-keys.lock.json');
const baseline = rd('scripts/fixtures/spec-baseline.json');
const fixture = rd('scripts/fixtures/spec-target-partition.json');
const clone = (x) => structuredClone(x);
const text = (errs) => errs.map(M.fmtProblem).join('\n');
const spec = readSpec(ROOT);
const pre = readPre(ROOT);

// A small curriculum: resource d has two sections; e is used nowhere.
const mini = () => ({
  resources: ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, url: `https://x/${id}`, ...(id === 'd' ? { sections: [{ key: 'one', title: 'One' }, { key: 'two', title: 'Two' }] } : {}) })),
  competencies: [
    { id: 'SF-01', learn: [{ res: 'a' }, { res: 'd', section: 'one' }], tree: [] },
    { id: 'SF-02', learn: [{ res: 'a' }, { res: 'd', section: 'two' }], tree: [{ id: 't', res: [{ id: 'a' }, { id: 'b' }] }] },
  ],
  projects: [{ id: 'P1', sources: ['https://x/c'] }], phases: [{ id: 1 }],
});

test('T-UNITS unitsOf returns unique units: shared placements are one unit, a topic use of a placed resource stays active, topic-only and project-only are supplementary', () => {
  const u = M.unitsOf(mini());
  assert.deepEqual([...u.active.keys()].sort(), ['a', 'd#one', 'd#two']);
  assert.deepEqual([...u.active.get('a').placedBy].sort(), ['SF-01', 'SF-02']);
  assert.deepEqual([...u.supplementary.keys()].sort(), ['b', 'c']);
  assert.deepEqual([...u.supplementary.get('c').via], ['project']);
  assert.equal(u.retired.size, 0);
  const p = M.currentPartition(mini());
  assert.deepEqual(p, { ACTIVE: ['a', 'd'], SUPPLEMENTARY: ['b', 'c'], RETIRED: [], UNREFERENCED: ['e'] });
});

test('T-UNITS retired wins: a retired resource leaves active and supplementary', () => {
  const u = M.unitsOf(mini(), new Set(['b', 'a']));
  assert.deepEqual([...u.retired.keys()].sort(), ['a', 'b']);
  assert.deepEqual([...u.active.keys()].sort(), ['d#one', 'd#two']);
  assert.deepEqual([...u.supplementary.keys()], ['c']);
});

test('T-UNITS the unit id grammar', () => {
  for (const ok of ['a', '3b1b-calculus', 'seeing-theory#probability-distributions', 'x.y_z#a1']) assert.ok(M.UNIT_ID.test(ok), ok);
  for (const bad of ['', 'A', 'a#', 'a#B', 'a#b#c', '#a', 'a b', 'a#one--two']) assert.ok(!M.UNIT_ID.test(bad), bad);
  assert.equal(M.unitId({ res: 'r' }), 'r');
  assert.equal(M.unitId({ res: 'r', section: 's' }), 'r#s');
});

test('T-WHOLE-SECTION a whole-resource tick completes no unit, and an archived tick does not either', () => {
  const p = { resources: { d: true }, units: {}, archived: { resources: { d: true } } };
  for (const u of ['d', 'd#one', 'd#two']) assert.equal(M.unitDone(p, u), false, u);
  assert.equal(M.unitDone({ units: { 'd#one': true } }, 'd#one'), true);
  assert.equal(M.unitDone({ units: { 'd#one': true } }, 'd#two'), false);
  assert.equal(M.unitDone(null, 'd'), false);
});

test('T-ARCH-ISOLATE units: a tick on resource A (live or archived) never marks resource B or a section of A', () => {
  const p = { resources: { a: true }, units: {}, archived: { resources: { gone: true } } };
  assert.equal(M.unitDone(p, 'b'), false);
  assert.equal(M.unitDone(p, 'gone'), false);
  assert.equal(M.unitDone(p, 'a#one'), false);
});

test('T-PART both partitions on the real data are disjoint and exhaustive; current ACTIVE is computed from the Learn lists', () => {
  const ids = cur.resources.map((r) => r.id);
  const now = M.currentPartition(cur);
  assert.equal(Object.values(now).flat().length, ids.length);
  assert.equal(new Set(Object.values(now).flat()).size, ids.length);
  assert.equal(now.ACTIVE.length, new Set(cur.competencies.flatMap((c) => c.learn.map((l) => l.res))).size, 'ACTIVE equals the distinct resources in Learn lists');
  assert.equal(now.RETIRED.length, 0, 'retired resources are no longer in the catalogue, so the current partition holds none');
  assert.equal(now.UNREFERENCED.length, 0);
  const t = targetPartition(spec, cur);
  const newIds = spec.newDefs.map((n) => n.id);
  assert.equal(t.ids.size, ids.length + retiredTarget(spec).size, 'the target ids are the catalogue plus the 17 retired ones');
  for (const n of newIds) { assert.ok(ids.includes(n), `${n} is in the catalogue (Batch 2 added it)`); assert.ok(t.partition.ACTIVE.includes(n), `${n} is ACTIVE in the target`); }
  for (const r of retiredTarget(spec)) assert.ok(!ids.includes(r), `${r} left the catalogue`);
  assert.equal(Object.values(t.partition).flat().length, t.ids.size);
  assert.equal(new Set(Object.values(t.partition).flat()).size, t.ids.size);
  for (const k of ['ACTIVE', 'SUPPLEMENTARY', 'RETIRED', 'UNREFERENCED']) assert.deepEqual(t.partition[k], fixture[k], `${k} equals the committed fixture`);
  assert.deepEqual(fixture.counts, { ACTIVE: 449, SUPPLEMENTARY: 102, RETIRED: 17, UNREFERENCED: 0 });
});

test('T-PART the target retires the verdict REMOVEs (after the StatQuest override) and the five global-removal ids (singular and plural lines)', () => {
  assert.deepEqual(spec.globalRemovals.sort(), ['ab-test-simulator-cuth', 'aced-ai-pm-interview-questions', 'aced-product-sense-interview', 'learnui-portfolio-case-study', 'prepfully-meta-product-sense-with-ai']);
  assert.equal(retiredTarget(spec).size, 17);
  assert.ok([...retiredTarget(spec)].every((id) => !id.startsWith('sq-')));
  for (const id of ['book-ddia', 'microsoft-rai-transparency-report-2026']) assert.ok(!placedIds(spec).has(id), `${id}: the placement line is commented out in the spec (owner decision 4), so no retired resource is placed`);
  assert.ok(fixture.RETIRED.includes('book-ddia'));
});

test('T-INV the three KEEP-but-placed resources are ACTIVE in the target; the inventory check fails when one is supplementary or a retired id is placed', () => {
  for (const id of ['langchain-academy-ambient-agents', 'sre-monitoring', 'anthropic-academy-ai-capabilities-limitations']) assert.ok(fixture.ACTIVE.includes(id), id);
  const t = targetPartition(spec, cur);
  const args = { targetIds: t.ids, fixture, verdicts: spec.verdicts, placed: placedIds(spec), retired: retiredTarget(spec) };
  assert.deepEqual(M.inventoryErrors({ ...args, target: t.partition }), []);
  const bad = clone(t.partition); bad.ACTIVE = bad.ACTIVE.filter((i) => i !== 'langchain-academy-ambient-agents'); bad.SUPPLEMENTARY.push('langchain-academy-ambient-agents');
  assert.match(text(M.inventoryErrors({ ...args, target: bad })), /langchain-academy-ambient-agents.*(KEEP resource that a sequence places|computed SUPPLEMENTARY)/s);
  const bad2 = clone(t.partition); bad2.RETIRED = bad2.RETIRED.filter((i) => i !== 'book-ddia'); bad2.ACTIVE.push('book-ddia');
  assert.match(text(M.inventoryErrors({ ...args, target: bad2 })), /book-ddia/);
  const bad3 = clone(t.partition); bad3.UNREFERENCED.push(bad3.ACTIVE.pop());
  assert.ok(M.inventoryErrors({ ...args, target: bad3 }).length >= 2, 'moving an id between classes is caught from both sides');
});

test('T-LOCK the key lock: valid changes pass; removal, rename, reuse of a retired key, a move between resources and a deleted entry are refused', () => {
  const curWith = (res) => ({ resources: Object.entries(res).map(([id, keys]) => ({ id, sections: keys.map((k) => ({ key: k, title: k })) })) });
  const base = { version: 1, resources: { r: { active: ['a', 'b'], retired: ['old'] } } };
  const run = (data, now) => text(M.vKeylock({ cur: curWith(data), lock: now, base }));
  assert.equal(run({ r: ['a', 'b'] }, base), '', 'unchanged');
  assert.equal(run({ r: ['a', 'b', 'c'], s: ['x'] }, { version: 1, resources: { r: { active: ['a', 'b', 'c'], retired: ['old'] }, s: { active: ['x'], retired: [] } } }), '', 'add a resource and a key');
  assert.equal(run({ r: ['a'] }, { version: 1, resources: { r: { active: ['a'], retired: ['old', 'b'] } } }), '', 'move active to retired');
  assert.match(run({ r: ['a'] }, { version: 1, resources: { r: { active: ['a'], retired: ['old'] } } }), /r#b.*removed/, 'removal');
  assert.match(run({ r: ['a', 'b2'] }, { version: 1, resources: { r: { active: ['a', 'b2'], retired: ['old'] } } }), /r#b.*removed/, 'rename');
  assert.match(run({ r: ['a', 'b', 'old'] }, { version: 1, resources: { r: { active: ['a', 'b', 'old'], retired: [] } } }), /r#old.*(retired key was added back|removed)/, 'reuse of a retired key');
  assert.match(run({ r: ['a'], s: ['b'] }, { version: 1, resources: { r: { active: ['a'], retired: ['old'] }, s: { active: ['b'], retired: [] } } }), /r#b.*removed/, 'move between resources');
  const shared = { version: 1, resources: { r: { active: ['a', 'b'], retired: ['old'] }, s: { active: ['a'], retired: [] } } };
  assert.equal(text(M.vKeylock({ cur: curWith({ r: ['a', 'b'], s: ['a'] }), lock: shared, base: shared })), '', 'two resources may share a section key');
  assert.match(run({}, { version: 1, resources: {} }), /deleted from the lock/, 'deleted entry');
  // data against the lock
  assert.match(text(M.vKeylock({ cur: curWith({ r: ['a', 'zz'] }), lock: base, base: null })), /r#zz.*not in the lock/);
  assert.match(text(M.vKeylock({ cur: curWith({ r: ['old'] }), lock: base, base: null })), /r#old.*retired section key is in use again/);
  assert.match(text(M.vKeylock({ cur: curWith({}), lock: base, base: null })), /locked as active but not a section/);
  assert.equal(text(M.vKeylock({ cur, lock, base: null })), '', 'the shipped lock matches the shipped data');
});

test('T-LOCK the base ref: a missing ref is a warning locally and an error in CI; a ref without the file means a new lock', () => {
  const missing = { ROADMAP_LOCK_BASE: 'no-such-ref-for-batch-1' };
  assert.match(readBaseLock(ROOT, missing).note, /lock history not checked/);
  const local = runModelChecks({ root: ROOT, cur, raw, env: { ...missing, CI: '' } });
  assert.deepEqual(local.errors, []);
  assert.ok(local.info.some((l) => /warning: lock history not checked/.test(l)));
  const ci = runModelChecks({ root: ROOT, cur, raw, env: { ...missing, CI: 'true' } });
  assert.ok(ci.errors.some((e) => /V-KEYLOCK.*lock history not checked/.test(e)));
  const head = readBaseLock(ROOT, { ROADMAP_LOCK_BASE: 'HEAD' });
  assert.ok(head.base && !head.note, 'HEAD exists; the file may not, which counts as a new lock');

  // First introduction: a base commit that exists but has no lock file is an empty baseline, never an error, even in CI.
  const root = execFileSync('git', ['rev-list', '--max-parents=0', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim().split(/\s+/)[0];
  const first = readBaseLock(ROOT, { ROADMAP_LOCK_BASE: root });
  assert.deepEqual([first.initial, first.note, first.base], [true, undefined, { version: 1, resources: {} }]);
  assert.deepEqual(runModelChecks({ root: ROOT, cur, raw, env: { ROADMAP_LOCK_BASE: root, CI: 'true' } }).errors, []);
});

test('T-LOCK-READ only a lock file the base tree lacks is an empty baseline; malformed or unreadable is an error in CI', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-lock-'));
  const g = (...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.test', '-c', 'commit.gpgsign=false', ...a], { cwd: tmp, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  g('init', '-q'); fs.mkdirSync(path.join(tmp, 'src/content/roadmap'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'src/content/roadmap/unit-keys.lock.json'), '{ not json'); g('add', '-A'); g('commit', '-q', '-m', 'bad lock');
  const bad = readBaseLock(tmp, { ROADMAP_LOCK_BASE: 'HEAD' });
  assert.deepEqual([bad.base, bad.initial], [null, undefined]); assert.match(bad.note, /not valid JSON/);
  const ci = runModelChecks({ root: ROOT, cur, raw, env: { ROADMAP_LOCK_BASE: 'HEAD', CI: 'true' } }); // ROOT's own HEAD: a readable lock
  assert.ok(!ci.errors.some((e) => /V-KEYLOCK.*not checked/.test(e)));
  fs.rmSync(tmp, { recursive: true, force: true });
  // The file is listed but cannot be read (a damaged or partial clone): a note, never an empty baseline.
  const unreadable = (...a) => { if (a[0] === 'show') throw new Error('fatal: bad object'); return a[0] === 'ls-tree' ? 'src/content/roadmap/unit-keys.lock.json\n' : ''; };
  const u = readBaseLock(ROOT, { ROADMAP_LOCK_BASE: 'x' }, unreadable);
  assert.deepEqual([u.base, u.initial], [null, undefined]); assert.match(u.note, /could not be read/);
  const treeFails = (...a) => { if (a[0] === 'ls-tree') throw new Error('fatal: not a tree'); return ''; };
  assert.match(readBaseLock(ROOT, { ROADMAP_LOCK_BASE: 'x' }, treeFails).note, /tree of x could not be read/);
});

test('T-REC valid records pass; each malformed record fails with its own message', () => {
  assert.equal(text(M.vPrereq({ prereq })), '');
  const hard = prereq.records.find((r) => r.target === 'hard'), down = prereq.records.find((r) => r.kind === 'hard' && r.target === 'recommended'), anomaly = prereq.records.find((r) => r.anomaly === 'no-such-link');
  const mutate = (id, fn) => { const p = clone(prereq); fn(p.records.find((r) => r.id === id)); return text(M.vPrereq({ prereq: p })); };
  assert.match(mutate(hard.id, (r) => { delete r.type; }), /target hard needs a type/);
  assert.match(mutate(hard.id, (r) => { r.confidence = 'certain'; }), /needs a confidence/);
  assert.match(mutate(hard.id, (r) => { r.benefit = 'x'; r.benefitStatus = 'documented'; }), /benefit is only for target recommended/);
  assert.match(mutate(down.id, (r) => { r.benefit = r.downgradeReason; r.benefitStatus = 'documented'; }), /copy of downgradeReason/);
  assert.match(mutate(down.id, (r) => { delete r.downgradeReason; }), /needs its downgradeReason/);
  assert.match(mutate(down.id, (r) => { r.benefit = 'x'; }), /unresolved must not carry a benefit text/);
  assert.match(mutate(hard.id, (r) => { r.kind = 'sideways'; }), /invalid kind/);
  assert.match(mutate(anomaly.id, (r) => { r.target = 'recommended'; r.kind = 'hard'; }), /no-such-link record has kind absent and target null/);
  assert.match(mutate(hard.id, (r) => { r.provenance = []; }), /provenance is empty/);
  assert.match(mutate(prereq.records.find((r) => r.population === 'ladder-legacy').id, (r) => { r.legacyReason = 'something else'; }), /legacyReason differs/);
  const dup = clone(prereq); dup.records.push(clone(dup.records[0]));
  assert.match(text(M.vDup({ cur, prereq: dup, evidence })), /duplicate prerequisite record id/);
  const kind = clone(prereq); kind.records.find((r) => r.id === hard.id).target = 'recommended'; // once applied, the target is the effective kind
  assert.match(text(M.vEq({ cur, prereq: kind, evidence })), new RegExp(`${hard.id}.*record kind recommended but the competency arrays say hard`));
  const gone = clone(prereq); gone.records = gone.records.filter((r) => r.id !== hard.id);
  assert.match(text(M.vEq({ cur, prereq: gone, evidence })), new RegExp(`${hard.id}.*has no record`));
  const cyc = clone(prereq); cyc.records.push({ ...hard, id: `${hard.to}>${hard.from}`, from: hard.to, to: hard.from });
  assert.match(text(M.vPrereq({ prereq: cyc, evidence })), /prerequisite cycle/);
});

test('T-REC population contract: spec records typed, ladder records legacy with the approved wording on all 11, no project records', () => {
  const by = (p) => prereq.records.filter((r) => r.population === p);
  assert.equal(by('ladder-legacy').length, 11);
  assert.ok(by('ladder-legacy').every((r) => r.target === null && r.legacyReason === 'ladder competency outside spec scope; no spec decision exists'));
  assert.equal(by('project').length, 0);
  assert.equal(by('spec').length, 331);
  assert.equal(by('spec').filter((r) => r.benefitStatus === 'unresolved').length, 35, 'no benefit is invented: 35 of the 40 downgrades stay unresolved, 5 have an accepted REC line');
  assert.ok(by('spec').filter((r) => r.downgradeReason).every((r) => r.benefit !== r.downgradeReason));
});

test('T-COUNTS the real data closes: 328 present pairs = 175 hard + 153 recommended after Batch 2 (174 + 40 + 1 + 113 before it)', () => {
  const { out, info } = M.vCounts({ cur, prereq, evidence });
  assert.deepEqual(out, []);
  const all = info.join('\n');
  assert.match(all, /P-SPEC pairs in the arrays: 328 \(175 hard, 153 recommended\)/);
  assert.match(all, /331 = 328 present pairs \(174 hard to hard \+ 40 downgraded \+ 1 removed \+ 113 recommended\) \+ 3 decision-only pairs/);
  assert.match(all, /175 hard \+ 153 recommended = 328 target pairs, 3 records with no pair/);
  assert.match(all, /P-LD pairs: 11 in the arrays, 11 legacy records; P-PROJ pairs: 59/);
  const dropped = clone(prereq); dropped.records = dropped.records.filter((r) => r.id !== 'AI-01>AI-02'); // a hard record: dropping the removed pair AI-18>PM-17 changes no array pair
  assert.match(text(M.vCounts({ cur, prereq: dropped }).out), /records account for 327 of 328/, 'before Batch 2 is applied');
  assert.match(text(M.vCounts({ cur, prereq: dropped, evidence }).out), /records give 327 target pairs but the arrays hold 328/, 'after it');
});

test('T-REF one actionable error per broken reference', () => {
  const c = mini(); c.competencies[0].learn.push({ res: 'nope' }, { res: 'd' }, { res: 'a', free: 'ghost' }); c.competencies[1].learn.push({ res: 'a', section: 'zzz' });
  c.competencies[1].tree[0].res.push({ id: 'phantom' }); c.competencies[0].visualDecision = 'DEC-001'; c.competencies[0].layer = 3;
  const ev = { decisions: [{ id: 'DEC-001', kind: 'owner-decision', subject: 'unknown-thing', decision: 'x', evidence: ['SRC-99'] }], sources: [], phases: [{ id: 7, evidence: ['SRC-98'] }], layers: [{ id: 1, evidence: ['SRC-97'] }] };
  const pr = { records: [{ id: 'A-1', decision: 'DEC-404', exception: { rationale: 'r', acceptedBy: 'DEC-001' } }] };
  const t = text(M.vRef({ cur: c, prereq: pr, evidence: ev }));
  for (const re of [/resource nope does not exist/, /free alternative ghost does not exist/, /section zzz is not a section/, /sectioned resource has a whole-resource learn entry/, /topic resource phantom does not exist/, /visualDecision DEC-001 is not a visual-not-applicable/, /layer 3 has no record/, /decision DEC-404 does not exist/, /acceptedBy DEC-001 is neither an owner-decision nor a delegated link-decision/, /evidence SRC-99 is not a source/, /subject unknown-thing does not resolve/, /phase 7.*not a phase/, /evidence SRC-98/, /evidence SRC-97/]) assert.match(t, re);
  assert.equal(text(M.vRef({ cur, prereq, evidence })), '', 'the real data has no broken references');
});

test('T-SRC SRC-05 and SRC-10 are never verified; an unverified source cannot carry an evidence-supported claim', () => {
  assert.equal(text(M.vSrc({ evidence })), '');
  assert.equal(evidence.sources.find((s) => s.id === 'SRC-05').verification, 'not-reverified');
  assert.equal(evidence.sources.find((s) => s.id === 'SRC-10').verification, 'blocked');
  const e = clone(evidence); e.sources.find((s) => s.id === 'SRC-05').verification = 'verified-live';
  assert.match(text(M.vSrc({ evidence: e })), /SRC-05 is recorded as verified-live/);
  const e2 = clone(evidence); e2.phases[0].decisionType = 'evidence-supported'; e2.phases[0].evidence = ['SRC-05', 'SRC-10'];
  assert.match(text(M.vSrc({ evidence: e2 })), /claims external support from unverified sources only/);
  const e3 = clone(evidence); e3.sources[3].id = 'SRC-09';
  assert.match(text(M.vSrc({ evidence: e3 })), /contiguous/);
});

test('T-DEC an invented date or a missing sourceRef fails; every decision is traceable', () => {
  assert.equal(text(M.vDec({ cur, prereq, evidence })), '');
  const e = clone(evidence); e.decisions.find((d) => d.basis === 'design-decision').date = '2026-12-14';
  assert.match(text(M.vDec({ cur, prereq, evidence: e })), /only an owner or a delegated decision carries a date/);
  const e2 = clone(evidence); e2.decisions.find((d) => d.basis === 'owner-decision').sourceRef = '';
  assert.match(text(M.vDec({ cur, prereq, evidence: e2 })), /sourceRef are required/);
  const e3 = clone(evidence); e3.decisions.find((d) => d.basis === 'derived-fact').status = 'documented-confirmed';
  assert.match(text(M.vDec({ cur, prereq, evidence: e3 })), /goes with status documented-not-confirmed/);
  assert.equal(evidence.decisions.filter((d) => d.basis === 'owner-decision').length, 6);
  assert.equal(evidence.decisions.filter((d) => d.kind === 'visual-not-applicable').length, 10);
  assert.equal(evidence.decisions.filter((d) => d.kind === 'awaiting-owner').length, 0, 'Batch 2 closed the six awaiting-owner records; DEC-024 to DEC-029 stay retired');
  assert.equal(evidence.decisions.filter((d) => d.basis === 'delegated-decision').length, 21);
  assert.ok(evidence.decisions.every((d) => ['owner-decision', 'delegated-decision'].includes(d.basis) || d.date === null), 'no date is invented');
  assert.ok(evidence.decisions.filter((d) => d.basis === 'delegated-decision').every((d) => d.date === '2026-12-15'));
});

test('T-DERIVE the committed records and evidence equal what the spec text derives, and the six cross-layer links each cite an accepting decision', () => {
  const d = deriveAll(spec, cur, raw, pre);
  assert.deepEqual(d.problems, []);
  assert.deepEqual(d.prerequisites, prereq);
  assert.deepEqual(d.evidence, evidence);
  assert.deepEqual(d.facts.cross, ['AI-01>SF-01', 'AI-06>SF-03', 'EV-03>PM-08', 'GV-07>PM-19', 'GV-09>AI-27', 'GV-10>PM-16']);
  for (const k of d.facts.cross) {
    const r = prereq.records.find((x) => x.id === k); const dec = evidence.decisions.find((x) => x.id === r.decision);
    const by = evidence.decisions.find((x) => x.id === r.exception.acceptedBy);
    assert.equal(dec.id, by.id, `${k}: the record's decision is its accepting decision`);
    assert.equal(by.basis, k === 'AI-01>SF-01' ? 'owner-decision' : 'delegated-decision');
    assert.equal(by.kind, k === 'AI-01>SF-01' ? 'owner-decision' : 'link-decision');
  }
});

test('T-BASELINE the baseline is a guard, not an allowlist: a new discrepancy, a missing entry and a stale entry each fail; the 81/26 split stays UNRESOLVED', () => {
  const found = discrepancies(spec, cur, deriveAll(spec, cur, raw, pre).facts);
  assert.deepEqual(baselineErrors(found, baseline.entries), []);
  assert.match(text(baselineErrors([...found, { id: 'D-NEW', source: 's', countingMethod: 'm', subject: 'x' }], baseline.entries)), /D-NEW.*new or changed spec discrepancy/);
  assert.match(text(baselineErrors(found, baseline.entries.slice(1))), /new or changed spec discrepancy/);
  assert.match(text(baselineErrors(found.slice(1), baseline.entries)), /stale/);
  assert.match(text(baselineErrors(found, baseline.entries.map((e) => ({ ...e, status: 'fine' })))), /invalid status/);
  const split = baseline.entries.find((e) => e.id === 'D-VERDICT-SPLIT');
  assert.equal(split.status, 'unresolved');
  assert.match(split.countingMethod, /header 81 KEEP \/ 26 REMOVE vs 75 \/ 33/);
  const total = found.find((e) => e.id === 'D-VERDICT-TOTAL');
  assert.match(total.countingMethod, /header 107 vs 90 raw lines expanded to 108 ids/);
  assert.deepEqual(spec.verdictLines.filter((l) => l.ids.length > 1).map((l) => [l.line, l.ids.length]), [[55, 13], [56, 6], [57, 2]]);
  assert.deepEqual(found.find((e) => e.id === 'D-KEEP-PLACED').subject.split(', '), ['anthropic-academy-ai-capabilities-limitations', 'langchain-academy-ambient-agents', 'sre-monitoring']);
});

test('T-SCHEMA unknown keys and bad enums in the new data files are refused by the Ajv schemas', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-model-'));
  const bad = clone(prereq); bad.records[0].surprise = true; bad.records[1].population = 'moon';
  const f = path.join(tmp, 'bad-prerequisites.json'); fs.writeFileSync(f, JSON.stringify(bad));
  const r = runModelChecks({ root: ROOT, cur, raw, env: { CI: '', ROADMAP_LOCK_BASE: 'HEAD', ROADMAP_PREREQ_FILE: f } });
  assert.match(r.errors.join('\n'), /model\[V-SCHEMA\].*prerequisites\.json.*"surprise"/s);
  assert.match(r.errors.join('\n'), /model\[V-SCHEMA\].*population/);
  fs.rmSync(tmp, { recursive: true });
  const c = clone(cur); c.resources[0].sections = [{ key: 'Bad Key', title: 'x' }]; c.competencies[0].learn[0].position = 'MIDDLE'; c.competencies[0].layer = 9;
  const t = text(M.optionalFieldErrors(c));
  assert.match(t, /invalid section key/); assert.match(t, /invalid position MIDDLE/); assert.match(t, /layer must be 1 to 4/);

  // Only an internal source may lack a URL, and an internal one may not have one.
  const Ajv = require('ajv/dist/2020').default;
  const ok = new Ajv({ strict: true, allErrors: true }).compile(JSON.parse(fs.readFileSync(path.join(ROOT, 'src/content/roadmap/evidence.schema.json'), 'utf8')));
  const ext = clone(evidence); ext.sources.find((x) => x.verification !== 'internal').url = null;
  const int = clone(evidence); int.sources.find((x) => x.verification === 'internal').url = 'https://example.test';
  assert.deepEqual([ok(evidence), ok(ext), ok(int)], [true, false, false]);
});

test('T-LEARN and T-LAYER are silent on the real data (all 86 spec competencies are modelled) and strict on a bad competency', () => {
  assert.equal(text(M.vLearn({ cur })), '');
  assert.match(M.vLayer({ cur, prereq, evidence }).info.join('\n'), /with a layer: 86/);
  const c = mini(); const fine = 'a purpose with exactly enough words to pass the word count rule here';
  c.competencies[0].learn = [{ res: 'a', position: 'PRACTISE', order: 1, purpose: 'too short' }, { res: 'b', position: 'PRACTISE', order: 1, purpose: fine }];
  c.competencies[1].learn = [{ res: 'a', position: 'DEEPEN', order: 1, purpose: fine, visual: true }, { res: 'b', position: 'START', order: 2, purpose: fine }];
  const t = text(M.vLearn({ cur: c }));
  assert.match(t, /needs exactly one START/); assert.match(t, /positions must not go backwards/); assert.match(t, /words \(6 to 20\)/); assert.match(t, /needs a visual entry or a visualDecision/);
});

test('T-BUILD roadmap-check runs the model checks: the real data exits 0 and prints the counts, a bad records file exits 1', () => {
  const env = { ...process.env, CI: '', ROADMAP_LOCK_BASE: 'HEAD' };
  const good = spawnSync(process.execPath, ['scripts/roadmap-check.mjs'], { cwd: ROOT, env, encoding: 'utf8' });
  assert.equal(good.status, 0, good.stderr + good.stdout);
  assert.match(good.stdout, /model\[V-COUNTS\] P-SPEC pairs in the arrays: 328 \(175 hard, 153 recommended\)/);
  assert.match(good.stdout, /model\[V-INV\] spec target partition over 568 ids \(551 catalogue \+ 17 retired\).*ACTIVE 449, SUPPLEMENTARY 102, RETIRED 17, UNREFERENCED 0/);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-model-'));
  const bad = clone(prereq); delete bad.records.find((r) => r.target === 'hard').type;
  const f = path.join(tmp, 'p.json'); fs.writeFileSync(f, JSON.stringify(bad));
  const res = spawnSync(process.execPath, ['scripts/roadmap-check.mjs'], { cwd: ROOT, env: { ...env, ROADMAP_PREREQ_FILE: f }, encoding: 'utf8' });
  fs.rmSync(tmp, { recursive: true });
  assert.equal(res.status, 1);
  assert.match(res.stderr, /model\[V-PREREQ\].*target hard needs a type\. Fix:/);
});

test('T-NOCHANGE the data Batch 2 did not touch is byte-identical to Batch 1, and the generated data is pinned to the Batch 2 hashes', () => {
  const was = rd('scripts/fixtures/batch1-protected-hashes.json'), now = rd('scripts/fixtures/batch2-protected-hashes.json');
  const sha = (s) => createHash('sha256').update(s).digest('hex');
  const lf = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
  for (const [f, h] of Object.entries(now.unchangedFiles)) { assert.equal(h, was.files[f], `${f} was not changed by Batch 2`); assert.equal(sha(lf(f)), h, `${f} changed`); }
  assert.equal(now.curriculumJson.before, was.files['src/content/roadmap/curriculum.json']);
  assert.equal(sha(lf('src/content/roadmap/curriculum.json')), now.curriculumJson.after, 'curriculum.json differs from the pinned Batch 2 output');
  assert.equal(sha(lf('src/content/roadmap/unit-keys.lock.json')), now.unitKeysLock.after);
  assert.notEqual(now.curriculumJson.after, now.curriculumJson.before, 'Batch 2 changed curriculum.json on purpose');
  const arrays = sha(JSON.stringify(cur.competencies.map((c) => [c.id, c.prereqs, c.recommended])));
  assert.equal(arrays, now.prereqRecommendedArrays.after); assert.equal(now.prereqRecommendedArrays.before, was.prereqRecommendedArrays);
  assert.equal(cur.competencies.reduce((n, c) => n + c.learn.length, 0), now.learnEntries.after.count); assert.equal(now.learnEntries.before.count, 584);
  assert.equal(sha(JSON.stringify(cur.competencies.map((c) => [c.id, c.learn]))), now.learnEntries.after.sha256);
});
