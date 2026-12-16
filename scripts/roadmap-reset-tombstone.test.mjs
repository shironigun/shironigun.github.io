// Plan A, Task 10, the activation gate: "Clear all progress" must stay cleared when this browser syncs with GitHub.
// A merge never removes work, so a reset leaves a tombstone ({ resets, undone } on the progress, see challengeMerge.js).
// Run: npm test. Everything is in memory: a stand-in localStorage and window, a mock GitHub (fetch), mocked timers.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// ── Browser stand-ins, set before the modules load (the same approach as roadmap-sync-schema.test.mjs) ──
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => storage.delete(k),
};
const handlers = {};
globalThis.window = {
  addEventListener: (t, fn) => { (handlers[t] ||= new Set()).add(fn); },
  removeEventListener: (t, fn) => { handlers[t]?.delete(fn); },
};
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };
mock.timers.enable({ apis: ['setTimeout'] });

const gh = { content: null, patches: [], posts: 0 };
globalThis.fetch = async (url, opts = {}) => {
  const path = String(url).replace('https://api.github.com', '');
  const method = opts.method || 'GET';
  const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => JSON.stringify(body) });
  const file = () => ({ 'roadmap-progress.json': { content: gh.content } });
  if (path === '/user') return reply(200, { login: 'tester' });
  if (path.startsWith('/gists?')) return reply(200, gh.content === null ? [] : [{ id: 'g1', html_url: 'https://gist/g1', files: file() }]);
  if (path === '/gists/g1' && method === 'GET') return gh.content === null ? reply(404, {}) : reply(200, { id: 'g1', html_url: 'https://gist/g1', files: file() });
  if (path === '/gists/g1' && method === 'PATCH') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; gh.patches.push(JSON.parse(gh.content)); return reply(200, { id: 'g1', html_url: 'https://gist/g1' }); }
  if (path === '/gists' && method === 'POST') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; gh.posts += 1; return reply(201, { id: 'g1', html_url: 'https://gist/g1' }); }
  return reply(404, {});
};

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const S = await import('../src/roadmap/store.js');
const Y = await import('../src/roadmap/sync.js');
const M = await import('../src/roadmap/challengeMerge.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const cur = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), read('practice.json')).curriculum;
S.initStore(cur);
const KEY = 'roadmap-progress';

// ── Builders. Times are relative to now, because a reset is stamped with the real clock. ──
const NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const HOUR = 3600 * 1000;
const before = (h) => iso(NOW - h * HOUR); // an old attempt, started before any reset made in this file
const sub = (o = {}) => ({ id: 'a1', startedAt: before(5), editedAt: before(4), submittedAt: before(4), answer: 'A', scores: {}, afterReveal: false, ...o });
const none = { challengeConflicts: [], challengeOverflow: [] };
const st = (attempts = [], extra = {}) => ({ challenges: attempts.length ? { CH1: { attempts } } : {}, archived: none, ...extra });
const tomb = (resets = [], undone = []) => ({ resets, undone });
const ids = (s, cid = 'CH1') => (s.challenges[cid]?.attempts || []).map((a) => a.id);
const lastReset = () => S.getProgress().challengeReset.resets.at(-1);
const afterReset = (min = 1) => iso(Date.parse(lastReset()) + min * 60 * 1000); // an attempt started after the reset
const permutations = (xs) => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));
const same = (x, y, msg) => assert.equal(M.canonical(x), M.canonical(y), msg);

const tick = () => { const t = Date.now(); while (Date.now() === t); };
const upd = (fn, o) => { tick(); S.update(fn, o); };
const blank = () => { S.resetProgress(); S.__clearTombstoneForTest(); }; // a browser that never cleared its progress
const fresh = () => {
  Y.disconnect();
  gh.content = null; gh.patches = []; gh.posts = 0;
  blank();
  storage.delete('roadmap-sync');
  S.retrySave();
  upd((d) => { d.meta.weeklyHours = 14; });
};
const give = (attempts) => upd((d) => { d.challenges = { ...d.challenges, CH1: { attempts } }; });
const remoteDoc = (over = {}) => ({ ...S.sanitize(null, cur), updated: '2030-01-01T00:00:00.000Z', ...over });
const gist = () => JSON.parse(gh.content);

// ───────────── (1) a reset, then a sync push ─────────────
test('RT-1 reset, then a sync push: the pushed payload and the remote do not regain the cleared attempts', async () => {
  fresh();
  give([sub({ id: 'x' }), sub({ id: 'y', startedAt: before(3) })]);
  await Y.connect('tok');
  assert.deepEqual(ids(gist()), ['x', 'y'], 'GitHub holds the attempts before the reset');
  S.resetProgress();
  assert.deepEqual(S.getProgress().challenges, {});
  await Y.syncNow({ quiet: false });
  assert.equal(gh.patches.length, 1, 'the reset was pushed');
  assert.deepEqual(gh.patches[0].challenges, {}, 'the pushed payload has no attempts');
  assert.deepEqual(ids(gist()), [], 'the remote has no attempts either');
  assert.equal(gist().challengeReset.resets.length, 1, 'and it carries the tombstone');
  assert.deepEqual(S.getProgress().challenges, {}, 'nothing came back locally');
  await Y.syncNow({ quiet: false });
  assert.deepEqual(ids(S.getProgress()), [], 'a second sync changes nothing');
  assert.deepEqual(ids(gist()), []);
});

// ───────────── (2) a reset, then a sync pull ─────────────
test('RT-2 reset, then a sync pull from a remote that still holds the old attempts: they do not come back', async () => {
  fresh();
  give([sub({ id: 'x' })]);
  await Y.connect('tok');
  S.resetProgress();
  await Y.syncNow({ quiet: false }); // GitHub now holds the reset
  // Another device that never saw the reset writes the old attempt back.
  gh.content = JSON.stringify(remoteDoc({ challenges: { CH1: { attempts: [sub({ id: 'x' }), sub({ id: 'old2', startedAt: before(2) })] } } }));
  await Y.syncNow({ quiet: false }); // this browser is unchanged since the last sync, so it pulls
  assert.deepEqual(S.getProgress().challenges, {}, 'the old attempts did not come back');
  assert.equal(S.getProgress().challengeReset.resets.length, 1);
  assert.notEqual(S.getProgress().updated, '2030-01-01T00:00:00.000Z', 'marked changed so the tombstone is pushed to GitHub');
  await Y.syncNow({ quiet: false });
  assert.deepEqual(gh.patches.at(-1).challenges, {}, 'the next push removes them from GitHub too');
  assert.equal(gh.patches.at(-1).challengeReset.resets.length, 1);
});

test('RT-2b reset, then "use GitHub\'s copy" after a conflict: the cleared attempts do not come back', async () => {
  fresh();
  give([sub({ id: 'x' })]);
  await Y.connect('tok');
  S.resetProgress();
  gh.content = JSON.stringify(remoteDoc({ challenges: { CH1: { attempts: [sub({ id: 'x' })] } } })); // both sides changed
  Y.setConflictResolver(async () => 'remote');
  await Y.syncNow({ quiet: false });
  Y.setConflictResolver(null);
  assert.deepEqual(S.getProgress().challenges, {});
});

// ───────────── (3) an attempt made after the reset survives ─────────────
test('RT-3 an attempt made on another device after the reset survives a pull; one made here survives a push', async () => {
  fresh();
  give([sub({ id: 'x' })]);
  await Y.connect('tok');
  S.resetProgress();
  await Y.syncNow({ quiet: false });
  // Pull direction: the other device made a new attempt after the reset, on top of its old one.
  gh.content = JSON.stringify(remoteDoc({ challenges: { CH1: { attempts: [sub({ id: 'x' }), sub({ id: 'new', startedAt: afterReset() })] } } }));
  await Y.syncNow({ quiet: false });
  assert.deepEqual(ids(S.getProgress()), ['new'], 'the new attempt is kept, the old one stays cleared');
  // Push direction: an attempt made here after the reset, against a remote that holds an old attempt.
  upd((d) => { d.challenges = { CH1: { attempts: [...d.challenges.CH1.attempts, sub({ id: 'mine', startedAt: afterReset(2) })] } }; });
  gh.content = JSON.stringify(remoteDoc({ updated: '2031-01-01T00:00:00.000Z', challenges: { CH1: { attempts: [sub({ id: 'x' })] } } }));
  Y.setConflictResolver(async () => 'local');
  await Y.syncNow({ quiet: false });
  Y.setConflictResolver(null);
  assert.deepEqual(gh.patches.at(-1).challenges.CH1.attempts.map((a) => a.id), ['new', 'mine'], 'the payload keeps both new attempts and not the old one');
  assert.deepEqual(ids(S.getProgress()), ['new', 'mine']);
});

test('RT-3b the cutoff is "at or before": an attempt started at the reset instant is cleared, one started 1 ms later is kept', () => {
  const R = iso(NOW);
  const m = M.mergeChallengeState(st([sub({ id: 'at', startedAt: R }), sub({ id: 'late', startedAt: iso(NOW + 1) }), sub({ id: 'early', startedAt: iso(NOW - 1) })], { challengeReset: tomb([R]) }), null);
  assert.deepEqual(ids(m), ['late']);
});

test('RT-3c archive entries from before the reset go with it, later ones stay', () => {
  const R = iso(NOW);
  const entry = (kind, attempt) => ({ key: M.entryKey('CH1', kind, attempt), challengeId: 'CH1', kind, archivedAt: iso(NOW + 5), attempt });
  const oldSub = sub({ id: 'o', startedAt: iso(NOW - HOUR) });
  const newSub = sub({ id: 'n', startedAt: iso(NOW + HOUR) });
  const overflow = (attempt) => ({ key: M.entryKey('CH1', 'overflow', attempt), challengeId: 'CH1', archivedAt: iso(NOW + 5), attempt });
  const oldReview = { id: 'o', scores: { q: 1 }, scoredAt: iso(NOW - HOUR) };
  const newReview = { id: 'n', scores: { q: 2 }, scoredAt: iso(NOW + HOUR) };
  const archived = { challengeConflicts: [entry('submission', oldSub), entry('submission', newSub), entry('review', oldReview), entry('review', newReview)], challengeOverflow: [overflow(oldSub), overflow(newSub)] };
  const m = M.mergeChallengeState({ challenges: {}, archived, challengeReset: tomb([R]) }, null);
  assert.deepEqual(m.archived.challengeConflicts.map((e) => e.attempt.id).sort(), ['n', 'n']);
  assert.deepEqual(m.archived.challengeOverflow.map((e) => e.attempt.id), ['n']);
});

// ───────────── (4) undo of a reset ─────────────
test('RT-4 undo of a reset restores the attempts and archives, and a later sync does not drop them', async () => {
  fresh();
  const conflict = M.mergeChallengeState(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  assert.equal(conflict.archived.challengeConflicts.length, 1);
  upd((d) => { d.challenges = conflict.challenges; d.archived = { ...d.archived, ...conflict.archived }; });
  give([...S.getProgress().challenges.CH1.attempts, sub({ id: 'z', startedAt: before(2) })]);
  const held = JSON.stringify([S.getProgress().challenges, S.getProgress().archived]);
  await Y.connect('tok');
  tick(); S.resetProgress(); // a reset in the same millisecond as the connect would share its stamp
  await Y.syncNow({ quiet: false }); // the reset reaches GitHub first
  assert.deepEqual(ids(gist()), []);
  tick(); S.undo(); // an undo in the same millisecond as the reset would share its stamp, and the sync would see no change
  assert.equal(JSON.stringify([S.getProgress().challenges, S.getProgress().archived]), held, 'everything is back');
  assert.deepEqual(S.getProgress().challengeReset.undone, S.getProgress().challengeReset.resets, 'the reset is recorded as undone, not forgotten');
  // The reset carries an updated stamp, so the undo is a plain local change and pushes; the resolver only guards a conflict.
  Y.setConflictResolver(async () => 'local');
  await Y.syncNow({ quiet: false });
  Y.setConflictResolver(null);
  assert.equal(JSON.stringify([S.getProgress().challenges, S.getProgress().archived]), held, 'a sync did not drop them');
  assert.deepEqual(ids(gist()), ['a1', 'z'], 'GitHub has them again');
  assert.equal(gist().archived.challengeConflicts.length, 1);
  // Another device that already pulled the reset now pulls the undo and gets the attempts back.
  Y.disconnect(); blank(); storage.delete('roadmap-sync');
  await Y.connect('tok');
  assert.deepEqual(ids(S.getProgress()), ['a1', 'z']);
});

test('RT-4b undo before the reset reached GitHub: a later sync does not drop the attempts either', async () => {
  fresh();
  give([sub({ id: 'x' })]);
  await Y.connect('tok');
  S.resetProgress();
  S.undo();
  assert.deepEqual(ids(S.getProgress()), ['x']);
  await Y.syncNow({ quiet: false });
  assert.deepEqual(ids(S.getProgress()), ['x']);
  assert.deepEqual(ids(gist()), ['x']);
});

test('RT-4c a second reset after an undo clears again (the new reset is a new instant)', async () => {
  fresh();
  give([sub({ id: 'x' })]);
  S.resetProgress();
  S.undo();
  S.resetProgress();
  assert.deepEqual(S.getProgress().challenges, {});
  const t = S.getProgress().challengeReset;
  assert.equal(t.resets.length, 2);
  assert.equal(t.undone.length, 1);
  const m = M.mergeChallengeState(S.getProgress(), st([sub({ id: 'x' })]));
  assert.deepEqual(ids(m), [], 'the old attempt stays cleared by the second reset');
});

test('RT-4d importing an older backup after a reset brings its attempts back (a deliberate restore lifts the reset)', () => {
  fresh();
  give([sub({ id: 'x' })]);
  const backup = JSON.parse(JSON.stringify({ ...S.getProgress(), exported: 'now' }));
  S.resetProgress();
  assert.deepEqual(S.getProgress().challenges, {});
  const { next, summary } = S.inspectBackup(backup, cur);
  assert.equal(summary.challengeAttempts, 1, 'the import summary counts the attempt it will bring back');
  S.applyBackup(next);
  assert.deepEqual(ids(S.getProgress()), ['x']);
  // ...whereas a backup made after the reset does not lift it.
  S.resetProgress();
  const after = JSON.parse(JSON.stringify({ ...S.getProgress(), exported: 'now' }));
  S.applyBackup(S.inspectBackup(after, cur).next);
  assert.deepEqual(S.getProgress().challenges, {});
});

// ───────────── (5) the merge is commutative with tombstones ─────────────
const R1 = iso(NOW - 2 * HOUR);
const R2 = iso(NOW + 2 * HOUR);
const variants = () => [
  st([sub({ id: 'old', startedAt: iso(NOW - 3 * HOUR) }), sub({ id: 'mid', startedAt: iso(NOW) })], { challengeReset: tomb([R1]) }),
  st([sub({ id: 'old', startedAt: iso(NOW - 3 * HOUR), answer: 'other' }), sub({ id: 'late', startedAt: iso(NOW + 3 * HOUR) })], { challengeReset: tomb([R2]) }),
  st([sub({ id: 'old', startedAt: iso(NOW - 3 * HOUR) }), sub({ id: 'mid', startedAt: iso(NOW) }), sub({ id: 'late', startedAt: iso(NOW + 3 * HOUR) })], { challengeReset: tomb([R1, R2], [R2]) }),
  st([sub({ id: 'old', startedAt: iso(NOW - 3 * HOUR) })]), // a device that never saw a reset
];

test('RT-5 the merge is commutative, idempotent and order-free with tombstones on either side', () => {
  const vs = variants();
  for (let i = 0; i < vs.length; i++) {
    for (let j = 0; j < vs.length; j++) {
      same(M.mergeChallengeState(vs[i], vs[j]), M.mergeChallengeState(vs[j], vs[i]), `merge(${i},${j}) equals merge(${j},${i})`);
      const m = M.mergeChallengeState(vs[i], vs[j]);
      same(M.mergeChallengeState(m, vs[j]), m, `idempotent (${i},${j})`);
      same(M.mergeChallengeState(m, m), m, `merging with itself (${i},${j})`);
    }
  }
  // Three-way: every grouping and order gives the same state.
  const [a, b, c] = vs;
  const outcomes = new Set();
  for (const [x, y, z] of permutations([a, b, c])) {
    outcomes.add(M.canonical(M.mergeChallengeState(M.mergeChallengeState(x, y), z)));
    outcomes.add(M.canonical(M.mergeChallengeState(x, M.mergeChallengeState(y, z))));
  }
  assert.equal(outcomes.size, 1);
  // The same for four versions, in all 24 orders.
  const all = new Set(permutations(vs).map((p) => M.canonical(p.reduce((acc, v) => M.mergeChallengeState(acc, v)))));
  assert.equal(all.size, 1);
});

test('RT-5b what the merge keeps: the latest reset not undone decides', () => {
  const vs = variants();
  const m = M.mergeChallengeState(vs[0], vs[1]); // resets R1 and R2, none undone: cutoff R2 clears everything started before it
  assert.deepEqual(ids(m), ['late']);
  assert.deepEqual(m.challengeReset, tomb([R1, R2]));
  const lifted = M.mergeChallengeState(m, st([], { challengeReset: tomb([], [R2]) })); // R2 undone: R1 decides again
  assert.deepEqual(lifted.challengeReset, tomb([R1, R2], [R2]));
  assert.deepEqual(ids(lifted), ['late'], 'what a merge already dropped is not remembered: restoring needs a copy that holds it');
  const back = M.mergeChallengeState(lifted, vs[0]); // vs[0] still holds "mid", and only R1 is in force again
  assert.deepEqual(ids(back), ['mid', 'late']);
});

test('RT-5c sanitize keeps a valid tombstone, normalises it, and drops a malformed one; export and import keep it', () => {
  const raw = { ...S.sanitize(null, cur), challengeReset: { resets: ['2026-12-01T00:00:00Z', 'nonsense', 5, '2026-12-01T00:00:00.000Z'], undone: 'no' } };
  const clean = S.sanitize(raw, cur);
  assert.deepEqual(clean.challengeReset, tomb(['2026-12-01T00:00:00.000Z']));
  assert.deepEqual(S.sanitize({ ...raw, challengeReset: 'junk' }, cur).challengeReset, tomb());
  assert.deepEqual(S.sanitize({ ...raw, challengeReset: [1, 2] }, cur).challengeReset, tomb());
  // A tombstone in a backup drops that backup's own older attempts.
  const withAttempt = { ...raw, challengeReset: { resets: [iso(NOW)], undone: [] }, challenges: { CH1: { attempts: [sub({ id: 'o', startedAt: before(1) }), sub({ id: 'n', startedAt: iso(NOW + HOUR) })] } } };
  assert.deepEqual(ids(S.sanitize(withAttempt, cur)), ['n']);
  // Export, import, export: the tombstone is byte-identical.
  fresh();
  S.resetProgress();
  const out = JSON.parse(JSON.stringify({ ...S.getProgress(), exported: 'x' }));
  const once = S.inspectBackup(out, cur).next;
  const twice = S.inspectBackup(JSON.parse(JSON.stringify(once)), cur).next;
  assert.equal(M.canonical(twice.challengeReset), M.canonical(out.challengeReset));
  // A hand-made backup with a non-object tombstone is refused as damaged, like the other sections.
  assert.throws(() => S.inspectBackup({ ...out, challengeReset: 'junk' }, cur), /damaged/);
});

test('RT-5d the tombstone sets are unbounded: nothing is dropped, so no cutoff or undo history is ever lost', () => {
  const many = Array.from({ length: 80 }, (_, i) => iso(NOW + i * 1000));
  const t = S.sanitize({ ...S.sanitize(null, cur), challengeReset: { resets: many, undone: many.slice(1) } }, cur).challengeReset;
  assert.equal(t.resets.length, 80);
  assert.equal(t.undone.length, 79);
  assert.equal(M.resetCutoff(t), Date.parse(many[0]), 'the first reset is still the effective one');
});

// ───────────── RT-8: many reset-and-undo cycles never revive an older reset's work ─────────────
test('RT-8 reset R1, then more than 50 reset-and-undo cycles: a stale device holding pre-R1 attempts cannot bring them back', async () => {
  fresh();
  give([sub({ id: 'old1' }), sub({ id: 'old2', startedAt: before(3) })]);
  await Y.connect('tok');
  const stale = { challenges: { CH1: { attempts: [sub({ id: 'old1' }), sub({ id: 'old2', startedAt: before(3) })] } } };
  S.resetProgress(); // R1
  for (let i = 0; i < 55; i++) { S.resetProgress(); S.undo(); } // each cycle adds a reset and undoes it
  const t = S.getProgress().challengeReset;
  assert.equal(t.resets.length, 56);
  assert.equal(t.undone.length, 55);
  assert.ok(Number.isFinite(M.resetCutoff(t)), 'R1 is still the effective reset');
  assert.deepEqual(S.getProgress().challenges, {});
  // push: the stale device's copy is on GitHub
  gh.content = JSON.stringify(remoteDoc({ updated: '2031-01-01T00:00:00.000Z', ...stale }));
  Y.setConflictResolver(async () => 'local');
  await Y.syncNow({ quiet: false });
  assert.deepEqual(gh.patches.at(-1).challenges, {}, 'the push does not carry them');
  assert.deepEqual(S.getProgress().challenges, {});
  // pull: GitHub again holds them, newer than this browser
  gh.content = JSON.stringify(remoteDoc({ updated: '2032-01-01T00:00:00.000Z', ...stale }));
  Y.setConflictResolver(async () => 'remote');
  await Y.syncNow({ quiet: false });
  Y.setConflictResolver(null);
  assert.deepEqual(S.getProgress().challenges, {}, 'the pull does not bring them back');
  // and the pure merge, both orders
  const mine = S.getProgress();
  same(M.mergeChallengeState(mine, st(stale.challenges.CH1.attempts)), M.mergeChallengeState(st(stale.challenges.CH1.attempts), mine));
  assert.deepEqual(M.mergeChallengeState(mine, st(stale.challenges.CH1.attempts)).challenges, {});
});

// ───────────── RT-9: a review entry follows its attempt, wherever the attempt lives ─────────────
test('RT-9 an old attempt in overflow (or in a conflict entry) with a post-reset review entry: both go, in either merge order', () => {
  const R = iso(NOW);
  const old = sub({ id: 'o', startedAt: iso(NOW - HOUR) });
  const review = { id: 'o', scores: { q: 3 }, scoredAt: iso(NOW + HOUR) }; // scored after the reset
  const reviewEntry = { key: M.entryKey('CH1', 'review', review), challengeId: 'CH1', kind: 'review', archivedAt: iso(NOW + HOUR), attempt: review };
  const overflowEntry = { key: M.entryKey('CH1', 'overflow', old), challengeId: 'CH1', archivedAt: iso(NOW - HOUR), attempt: old };
  const conflictEntry = { key: M.entryKey('CH1', 'submission', old), challengeId: 'CH1', kind: 'submission', archivedAt: iso(NOW - HOUR), attempt: old };
  const empty = { challenges: {}, archived: none };
  const cases = {
    overflow: { challenges: {}, archived: { challengeConflicts: [reviewEntry], challengeOverflow: [overflowEntry] } },
    conflict: { challenges: {}, archived: { challengeConflicts: [reviewEntry, conflictEntry], challengeOverflow: [] } },
  };
  for (const [name, holder] of Object.entries(cases)) {
    const resetSide = { ...empty, challengeReset: tomb([R]) };
    const ab = M.mergeChallengeState(resetSide, holder);
    const ba = M.mergeChallengeState(holder, resetSide);
    same(ab, ba, `${name}: commutative`);
    assert.deepEqual(ab.archived, none, `${name}: the attempt and its review entry are both gone`);
    // the tombstone on the same side as the entries
    assert.deepEqual(M.mergeChallengeState({ ...holder, challengeReset: tomb([R]) }, null).archived, none, `${name}: one-sided`);
    same(M.mergeChallengeState(ab, holder), ab, `${name}: idempotent`);
  }
  // a review entry whose attempt exists nowhere goes only when its scoring is at or before the cutoff
  const orphan = (at) => { const r = { id: 'gone', scores: {}, scoredAt: at }; return { challenges: {}, archived: { challengeConflicts: [{ key: M.entryKey('CH1', 'review', r), challengeId: 'CH1', kind: 'review', archivedAt: at, attempt: r }], challengeOverflow: [] }, challengeReset: tomb([R]) }; };
  assert.equal(M.mergeChallengeState(orphan(R), null).archived.challengeConflicts.length, 0);
  assert.equal(M.mergeChallengeState(orphan(iso(NOW + 1)), null).archived.challengeConflicts.length, 1);
  // an attempt started after the reset keeps its review entry
  const fresh1 = sub({ id: 'n', startedAt: iso(NOW + HOUR) });
  const keepReview = { id: 'n', scores: { q: 1 }, scoredAt: iso(NOW + 2 * HOUR) };
  const keep = { challenges: { CH1: { attempts: [fresh1] } }, archived: { challengeConflicts: [{ key: M.entryKey('CH1', 'review', keepReview), challengeId: 'CH1', kind: 'review', archivedAt: iso(NOW + 2 * HOUR), attempt: keepReview }], challengeOverflow: [] }, challengeReset: tomb([R]) };
  assert.equal(M.mergeChallengeState(keep, null).archived.challengeConflicts.length, 1);
});

// ───────────── (6) a schema-3 store without the tombstone loads unchanged ─────────────
test('RT-6 a schema-3 store written before the tombstone loads unchanged', () => {
  fresh();
  const a = M.mergeChallengeState(st([sub({ answer: 'A' }), sub({ id: 'd', startedAt: before(1), submittedAt: null, editedAt: before(1), answer: 'draft' })]), st([sub({ answer: 'B' })]));
  upd((d) => { d.challenges = a.challenges; d.archived = { ...d.archived, ...a.archived }; });
  const old = JSON.parse(JSON.stringify(S.getProgress()));
  delete old.challengeReset; // what a build before Task 10 saved
  old.schema = 3; delete old.units; // and before schema 4
  assert.equal(old.schema, 3);
  storage.set(KEY, JSON.stringify(old));
  handlers.storage.forEach((fn) => fn({ key: KEY }));
  const p = S.getProgress();
  assert.deepEqual(p.challengeReset, tomb(), 'an empty tombstone');
  assert.equal(M.canonical([p.challenges, p.archived]), M.canonical([old.challenges, old.archived]), 'attempts and archives untouched');
  assert.equal(p.schema, 4);
  for (const k of ['comps', 'projects', 'sessions', 'prefs', 'ladder', 'meta']) assert.equal(M.canonical(p[k]), M.canonical(old[k]), k);
  // And it round-trips through sanitize and import without a change.
  assert.equal(M.canonical(S.sanitize(old, cur)), M.canonical(S.sanitize(JSON.parse(JSON.stringify(S.sanitize(old, cur))), cur)));
  const { next } = S.inspectBackup(old, cur);
  assert.equal(M.canonical(next.challenges), M.canonical(old.challenges));
});

test('RT-7 a state with no tombstone at all (not even the empty one) merges as before', () => {
  const a = { challenges: { CH1: { attempts: [sub({ id: 'x' })] } }, archived: none };
  const b = { challenges: { CH1: { attempts: [sub({ id: 'y', startedAt: before(1) })] } }, archived: none };
  const m = M.mergeChallengeState(a, b);
  assert.deepEqual(ids(m), ['x', 'y']);
  assert.deepEqual(m.challengeReset, tomb());
});

test('RT-updated a reset is a change: it has an updated stamp, so the next local change pushes instead of conflicting', async () => {
  const { syncDecision } = await import('../src/roadmap/sync.js');
  fresh();
  S.resetProgress();
  const u = S.getProgress().updated;
  assert.ok(u && !Number.isNaN(Date.parse(u)), 'updated is an ISO string');
  assert.equal(syncDecision({ local: u, remote: u, synced: u }), 'none');
  upd((s) => ({ ...s, meta: { ...s.meta, onboarded: true } }));
  const later = S.getProgress().updated;
  assert.notEqual(later, u);
  assert.equal(syncDecision({ local: later, remote: u, synced: u }), 'push');
});
