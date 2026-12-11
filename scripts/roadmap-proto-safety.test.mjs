// Prototype-pollution safety (CodeQL js/prototype-pollution-utility) and complete regex escaping (js/incomplete-sanitization).
// Keys named __proto__, constructor or prototype in imported or synced progress must never reach Object.prototype and
// never survive into the cleaned result. JSON.parse makes __proto__ an own key, exactly as a real backup file would.
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => storage.delete(k),
};
globalThis.window = { addEventListener() {}, removeEventListener() {} };
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const S = await import('../src/roadmap/store.js');
const L = await import('../src/roadmap/logic.js');
const M = await import('../src/roadmap/challengeMerge.js');
const { isSafeKey, safeEntries } = await import('../src/roadmap/safeKey.js');
const { resolveKey, escapeRegExp } = await import('./lib/progress-write-scan.mjs');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const practice = read('practice.json');
const full = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), practice).curriculum;
const cur = learnerCurriculum(full, { ...practice, live: true });
const idx = L.indexCurriculum(cur);

const BAD = ['__proto__', 'constructor', 'prototype'];
const HASH = 'a'.repeat(64);
const clean = () => {
  for (const k of ['polluted', 'status', 'deliverables', 'attempts', 'x']) {
    assert.equal(Object.prototype[k], undefined, `Object.prototype.${k} must stay unset`);
    assert.equal(({})[k], undefined);
  }
  assert.equal(Object.keys(Object.prototype).length, 0, 'no enumerable key was added to Object.prototype');
};
// An object whose own keys are the three dangerous names (built from JSON text so __proto__ is an own key).
const evilObj = (inner) => JSON.parse(`{${BAD.map((k) => `"${k}":${JSON.stringify(inner)}`).join(',')}}`);
const hasBad = (o) => BAD.some((k) => Object.hasOwn(o, k));
const compId = cur.competencies[0].id;
const projId = cur.projects[0].id;

const hostile = () => {
  const attempt = { id: 'a1', startedAt: '2026-12-10T10:00:00.000Z', editedAt: '2026-12-10T10:30:00.000Z', answer: 'x', scores: evilObj(5), afterReveal: false };
  const raw = { schema: 2 };
  raw.comps = { ...evilObj({ status: 'validated', polluted: true }), [compId]: { status: 'in-progress', criteria: evilObj(true) } };
  raw.projects = { ...evilObj({ status: 'delivered', deliverables: evilObj(true) }), [projId]: { status: 'in-progress', deliverables: { ...evilObj(true), d1: true } } };
  raw.resources = evilObj(true);
  raw.topics = evilObj(true);
  raw.archived = { ...evilObj({ status: 'validated' }), projects: evilObj({ status: 'delivered', deliverables: evilObj(true) }) };
  raw.challenges = { ...evilObj({ attempts: [attempt] }), CH1: { attempts: [attempt] } };
  raw.prefs = { detail: evilObj(1) };
  raw.ladder = { show: { ...evilObj({ ab: true }), [cur.rungIds[0]]: { ...evilObj(true), ab: true } } };
  return raw;
};

test('PS-1a the hostile fixture really has the dangerous keys as own keys', () => {
  const raw = hostile();
  assert.ok(hasBad(raw.comps) && hasBad(raw.projects) && hasBad(raw.challenges) && hasBad(raw.resources));
  clean();
});

test('PS-1b sanitize drops __proto__, constructor and prototype from every map and does not pollute', () => {
  const out = S.sanitize(hostile(), cur);
  clean();
  for (const [name, o] of Object.entries({ comps: out.comps, projects: out.projects, resources: out.resources, topics: out.topics, archived: out.archived, 'archived.projects': out.archived.projects || {}, challenges: out.challenges, 'prefs.detail': out.prefs.detail, 'ladder.show': out.ladder.show })) {
    assert.ok(!hasBad(o), `${name} holds none of the dangerous keys`);
  }
  assert.ok(!hasBad(out.comps[compId].criteria));
  assert.ok(!hasBad(out.projects[projId].deliverables));
  assert.equal(out.projects[projId].deliverables.d1, true, 'normal keys still come through');
  assert.equal(out.comps[compId].status, 'in-progress');
  assert.deepEqual(out.challenges.CH1.attempts.map((a) => a.id), ['a1']);
  assert.ok(!hasBad(out.challenges.CH1.attempts[0].scores));
  assert.ok(!hasBad(out.ladder.show[cur.rungIds[0]]));
  assert.equal(out.ladder.show[cur.rungIds[0]].ab, true);
});

test('PS-1c inspectBackup on the hostile object does not pollute and returns clean maps', () => {
  const raw = hostile();
  const { next } = S.inspectBackup(raw, cur);
  clean();
  assert.ok(!hasBad(next.comps) && !hasBad(next.projects) && !hasBad(next.challenges) && !hasBad(next.archived));
  // and again through a JSON round trip, as a file import does
  const { next: again } = S.inspectBackup(JSON.parse(JSON.stringify(raw)), cur);
  clean();
  assert.ok(!hasBad(again.comps) && !hasBad(again.challenges));
});

test('PS-1d sanitizeChallenges and mergeChallengeState drop the dangerous challenge ids and score keys', () => {
  const attempt = { id: 'a1', startedAt: '2026-12-10T10:00:00.000Z', editedAt: '2026-12-10T10:30:00.000Z', answer: 'x', scores: evilObj(5) };
  const out = M.sanitizeChallenges({ ...evilObj({ attempts: [attempt] }), CH1: { attempts: [attempt] } }, [], [], null);
  clean();
  assert.deepEqual(Object.keys(out.challenges), ['CH1']);
  assert.ok(!hasBad(out.challenges.CH1.attempts[0].scores));
  const merged = M.mergeChallengeState({ challenges: evilObj({ attempts: [attempt] }) }, { challenges: { CH1: { attempts: [attempt] } } });
  clean();
  assert.deepEqual(Object.keys(merged.challenges), ['CH1']);
});

// A project with a given prerequisite list, in a copy of the curriculum (the shared one is never touched).
const indexWith = (id, patch) => {
  const c = structuredClone(cur);
  Object.assign(c.projects.find((p) => p.id === id), patch);
  return L.indexCurriculum(c);
};
const hostileWrite = (before, status) => ({ status, deliverables: { ...evilObj(true), d1: true, d2: true } });

test('PS-2a1 guardProjectWrite, project genuinely locked: keeps existing ticks, adds none, strips dangerous keys', () => {
  const id = 'P1';
  const progress = { comps: {}, projects: {}, challenges: {} };
  assert.ok(L.kitReady(idx.projById.get(id)), 'precondition: kit ready, so only the lock branch applies');
  assert.equal(L.isLocked(idx, progress, id), true, 'precondition: locked');
  const before = { status: 'in-progress', deliverables: { d1: true } };
  const next = hostileWrite(before, 'delivered');
  assert.ok(hasBad(next.deliverables), 'precondition: hostile keys are own keys');
  L.guardProjectWrite(idx, progress, id, before, next);
  clean();
  assert.ok(!hasBad(next.deliverables), 'dangerous keys are absent');
  assert.deepEqual(Object.keys(next.deliverables), ['d1'], 'existing tick kept, the new tick refused');
  assert.equal(next.status, 'in-progress', 'status cannot rise to delivered while locked');
});

test('PS-2a2 guardProjectWrite, project genuinely unlocked: keeps the new tick, strips dangerous keys', () => {
  const id = 'P1';
  const open = indexWith(id, { prereqs: [] });
  const progress = { comps: {}, projects: {}, challenges: {} };
  assert.ok(L.kitReady(open.projById.get(id)));
  assert.equal(L.isLocked(open, progress, id), false, 'precondition: unlocked');
  const before = { status: 'in-progress', deliverables: { d1: true } };
  const next = hostileWrite(before, 'delivered');
  assert.ok(hasBad(next.deliverables));
  L.guardProjectWrite(open, progress, id, before, next);
  clean();
  assert.ok(!hasBad(next.deliverables), 'dangerous keys are absent');
  assert.deepEqual(Object.keys(next.deliverables).sort(), ['d1', 'd2'], 'new tick kept');
  assert.equal(next.status, 'delivered');
});

test('PS-2a3 guardProjectWrite, kit not ready (M3, empty kitUrl): no new ticks, no rise in status, dangerous keys stripped', () => {
  const id = 'M3';
  const m3 = idx.projById.get(id);
  assert.equal(L.kitReady(m3), false, 'precondition: the kit is not ready');
  assert.ok(!m3.kitUrl);
  const progress = { comps: {}, projects: {}, challenges: {} };
  const before = { status: 'not-started', deliverables: { d1: true } };
  const next = hostileWrite(before, 'delivered');
  assert.ok(hasBad(next.deliverables));
  L.guardProjectWrite(idx, progress, id, before, next);
  clean();
  assert.ok(!hasBad(next.deliverables), 'dangerous keys are absent');
  assert.deepEqual(Object.keys(next.deliverables), ['d1']);
  assert.equal(next.status, 'not-started');
});

test('PS-2b enforceWrite with dangerous keys everywhere does not pollute', () => {
  const before = S.sanitize(hostile(), cur);
  const next = JSON.parse(JSON.stringify(hostile()));
  next.challenges = { ...evilObj({ attempts: [] }), ...JSON.parse(JSON.stringify(before.challenges)) };
  const beforeWithBad = { ...before, challenges: { ...evilObj({ attempts: [] }), ...before.challenges } };
  assert.ok(hasBad(beforeWithBad.challenges));
  assert.ok(hasBad(next.challenges) && hasBad(next.comps) && hasBad(next.projects) && hasBad(next.resources) && hasBad(next.archived), 'precondition: hostile keys are own keys in next');
  const out = L.enforceWrite(idx, beforeWithBad, next);
  clean();
  assert.ok(Array.isArray(out));
  for (const name of ['challenges', 'comps', 'projects', 'resources', 'topics', 'archived']) assert.ok(!hasBad(next[name]), `next.${name} holds none of the dangerous keys`);
  assert.ok(!hasBad(next.prefs.detail) && !hasBad(next.ladder.show));
  // legitimate entries are preserved
  assert.deepEqual(next.challenges.CH1.attempts.map((a) => a.id), ['a1']);
  assert.ok(next.comps[compId] && next.projects[projId]);
  assert.equal(next.projects[projId].deliverables.d1, true);
});

test('PS-2b2 enforceWrite removes dangerous challenge ids that exist only in next, keeps real ones', () => {
  const attempt = { id: 'a1', startedAt: '2026-12-10T10:00:00.000Z', editedAt: '2026-12-10T10:30:00.000Z', answer: 'x', afterReveal: false };
  const before = { comps: {}, projects: {}, challenges: { CH1: { attempts: [attempt] } } };
  const next = JSON.parse(JSON.stringify({ comps: {}, projects: {}, challenges: { CH1: { attempts: [attempt] }, CH2: { attempts: [] } } }));
  for (const k of BAD) Object.defineProperty(next.challenges, k, { value: { attempts: [attempt] }, enumerable: true, configurable: true, writable: true });
  assert.ok(BAD.every((k) => Object.hasOwn(next.challenges, k)), 'precondition: own dangerous keys only in next');
  assert.ok(!hasBad(before.challenges));
  L.enforceWrite(idx, before, next);
  clean();
  for (const k of BAD) assert.equal(Object.hasOwn(next.challenges, k), false, `${k} removed`);
  assert.deepEqual(Object.keys(next.challenges).sort(), ['CH1', 'CH2']);
  assert.deepEqual(next.challenges.CH1.attempts.map((a) => a.id), ['a1']);
});

test('PS-2c enforceWrite strips dangerous keys from the known nested maps and leaves ordinary entries alone', () => {
  const rung = cur.rungIds[0];
  const attempt = () => ({ id: 'a1', startedAt: '2026-12-10T10:00:00.000Z', editedAt: '2026-12-10T10:30:00.000Z', answer: 'x', afterReveal: false, scores: { ...evilObj(5), clarity: 4 } });
  const raw = {
    comps: { [compId]: { status: 'in-progress', criteria: { ...evilObj(true), c1: true } } },
    projects: { [projId]: { status: 'in-progress', deliverables: { ...evilObj(true), d1: true } }, Z9: { status: 'in-progress', deliverables: { ...evilObj(true), z1: true } } },
    archived: {
      projects: { ...evilObj({ status: 'delivered', deliverables: evilObj(true) }), Q7: { status: 'in-progress', deliverables: { ...evilObj(true), q1: true } } },
      'XX-01': { status: 'in-progress', criteria: { ...evilObj(true), c1: true } },
      challengeConflicts: [{ key: HASH, challengeId: 'CH1', kind: 'draft', attempt: attempt() }],
      challengeOverflow: [{ key: HASH, challengeId: 'CH1', attempt: attempt() }],
    },
    ladder: { show: { [rung]: { ...evilObj(true), ab: true } } },
    challenges: { CH1: { attempts: [attempt()] } },
  };
  // Build the hostile `next` from JSON text so every dangerous key is an own key, then check the preconditions.
  const next = JSON.parse(JSON.stringify(raw));
  for (const o of [next.archived.projects, next.comps[compId].criteria, next.projects[projId].deliverables, next.projects.Z9.deliverables, next.archived.projects.Q7.deliverables, next.archived['XX-01'].criteria, next.ladder.show[rung], next.challenges.CH1.attempts[0].scores, next.archived.challengeConflicts[0].attempt.scores, next.archived.challengeOverflow[0].attempt.scores]) {
    assert.ok(hasBad(o), 'precondition: hostile own keys');
  }
  // d1 was already ticked, so the lock rule (no new ticks on a locked project) keeps it and the only change is the key strip.
  const before = { comps: {}, projects: { [projId]: { status: 'in-progress', deliverables: { d1: true } } }, challenges: {} };
  L.enforceWrite(idx, before, next);
  clean();
  const gone = (o, ok) => { assert.ok(!hasBad(o), 'dangerous keys gone'); assert.deepEqual(Object.keys(o), ok, 'ordinary entries unchanged'); };
  gone(next.comps[compId].criteria, ['c1']);
  gone(next.projects[projId].deliverables, ['d1']);
  gone(next.projects.Z9.deliverables, ['z1']);
  gone(next.archived.projects, ['Q7']);
  assert.equal(next.archived.projects.Q7.status, 'in-progress');
  gone(next.archived.projects.Q7.deliverables, ['q1']);
  gone(next.archived['XX-01'].criteria, ['c1']);
  gone(next.ladder.show[rung], ['ab']);
  gone(next.challenges.CH1.attempts[0].scores, ['clarity']);
  gone(next.archived.challengeConflicts[0].attempt.scores, ['clarity']);
  gone(next.archived.challengeOverflow[0].attempt.scores, ['clarity']);
});

test('PS-2e guardProjectWrite with an Object.prototype id returns without writing anything', () => {
  for (const id of BAD) {
    const before = { status: 'not-started', deliverables: {}, evidenceRun: undefined };
    const next = { status: 'delivered', deliverables: { d1: true }, evidenceRun: { runId: 'r' } };
    const snapshot = JSON.stringify(next);
    const progress = { comps: {}, projects: {}, challenges: {} };
    const out = L.guardProjectWrite(idx, progress, id, before, next);
    clean();
    assert.equal(out, next, `${id}: returns the entry it was given`);
    assert.equal(JSON.stringify(next), snapshot, `${id}: nothing was written`);
  }
  // enforceWrite with these ids as project and competency keys also leaves Object.prototype alone
  const next = { comps: evilObj({ status: 'validated' }), projects: evilObj({ status: 'delivered', deliverables: { d1: true } }), challenges: {} };
  L.enforceWrite(idx, { comps: {}, projects: {}, challenges: {} }, next);
  clean();
});

test('PS-2f projectAfterEdit with an Object.prototype id returns { downgraded: false } and writes nothing', () => {
  for (const id of BAD) {
    const before = { status: 'delivered', deliverables: { d1: true, d2: true } };
    const next = { status: 'delivered', deliverables: { d1: true } }; // an untick would normally downgrade
    const snapshot = JSON.stringify(next);
    const out = L.projectAfterEdit(idx, { comps: {}, projects: {}, challenges: {} }, id, before, next);
    clean();
    assert.deepEqual(out, { downgraded: false }, id);
    assert.equal(JSON.stringify(next), snapshot, `${id}: next is byte-identical`);
  }
  // restoreConflict with an archive entry whose challenge id is dangerous refuses and leaves everything alone
  for (const id of BAD) {
    const progress = { challenges: {}, archived: { challengeConflicts: [{ key: HASH, challengeId: id, kind: 'draft', attempt: { id: 'a1' } }], challengeOverflow: [] } };
    assert.deepEqual(L.restoreConflict(progress, HASH, '2026-12-10T10:00:00.000Z'), { refused: 'not-found' });
    clean();
    assert.deepEqual(progress.challenges, {});
  }
});

test('PS-2d the shared key helper', () => {
  for (const k of BAD) assert.equal(isSafeKey(k), false);
  for (const k of ['P1', 'CH1', 'a', 'proto', 'constructors']) assert.equal(isSafeKey(k), true);
  assert.deepEqual(safeEntries(evilObj(1)), []);
  assert.deepEqual(safeEntries(null), []);
  assert.deepEqual(safeEntries({ a: 1, ...evilObj(2) }), [['a', 1]]);
});

test('PS-3 resolveKey and escapeRegExp: every metacharacter, backslash included, is escaped', () => {
  assert.equal(resolveKey("'roadmap-progress'", ''), 'roadmap-progress');
  assert.equal(resolveKey('KEY', "const KEY = 'roadmap-progress';"), 'roadmap-progress');
  assert.equal(resolveKey('$K', "const $K = 'a';"), 'a');
  assert.equal(resolveKey('OTHER', "const KEY = 'roadmap-progress';"), null);
  assert.equal(resolveKey('a(b', "const a(b = 'x';"), null, 'not an identifier: never compiled into a pattern');
  assert.equal(resolveKey('a\\', "const a\\ = 'x';"), null);
  assert.equal(escapeRegExp('a\\b'), 'a\\\\b', 'a backslash is doubled');
  assert.equal(escapeRegExp('$.*+?^{}()|[]\\'), '\\$\\.\\*\\+\\?\\^\\{\\}\\(\\)\\|\\[\\]\\\\');
  for (const s of ['a\\', '\\', '\\d+', '[', '(', 'x.y', '$a', 'a|b', '\\\\']) {
    assert.ok(new RegExp(`^${escapeRegExp(s)}$`).test(s), `matches itself: ${s}`);
    assert.doesNotThrow(() => new RegExp(escapeRegExp(s)));
  }
  assert.ok(!new RegExp(`^${escapeRegExp('a.c')}$`).test('abc'), 'a dot is only a dot');
});
