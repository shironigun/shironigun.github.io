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

test('PS-2a guardProjectWrite with dangerous deliverable keys does not pollute and removes them', () => {
  const before = { status: 'not-started', deliverables: {} };
  for (const locked of [true, false]) {
    const progress = { comps: {}, projects: {}, challenges: {} };
    const next = { status: 'not-started', deliverables: { ...evilObj(true), d1: true } };
    const id = locked ? projId : cur.projects.find((p) => p.kind !== 'mini')?.id || projId;
    L.guardProjectWrite(idx, progress, id, before, next);
    clean();
    assert.ok(!hasBad(next.deliverables), 'dangerous keys are removed');
  }
});

test('PS-2b enforceWrite with dangerous keys everywhere does not pollute', () => {
  const before = S.sanitize(hostile(), cur);
  const next = JSON.parse(JSON.stringify(hostile()));
  next.challenges = { ...evilObj({ attempts: [] }), ...JSON.parse(JSON.stringify(before.challenges)) };
  const beforeWithBad = { ...before, challenges: { ...evilObj({ attempts: [] }), ...before.challenges } };
  assert.ok(hasBad(beforeWithBad.challenges));
  const out = L.enforceWrite(idx, beforeWithBad, next);
  clean();
  assert.ok(out);
});

test('PS-2c the shared key helper', () => {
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
