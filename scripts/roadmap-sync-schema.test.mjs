// Plan A, Task 5: saved progress schema 3, the challenge merge, every path that replaces or publishes the whole state,
// and what happens when this browser cannot save. Run: npm test. Everything is in memory: a stand-in localStorage and
// window, a mock GitHub (fetch), and mocked timers. Nothing touches a browser or the network.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

// ── Browser stand-ins, set before the modules load ──
const storage = new Map();
let quotaFull = false;
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { if (quotaFull) throw Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' }); storage.set(k, String(v)); },
  removeItem: (k) => storage.delete(k),
};
const handlers = {};
globalThis.window = {
  addEventListener: (t, fn) => { (handlers[t] ||= new Set()).add(fn); },
  removeEventListener: (t, fn) => { handlers[t]?.delete(fn); },
};
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };
mock.timers.enable({ apis: ['setTimeout'] });

// A mock GitHub: one gist holding the progress file.
const gh = { content: null, patches: [], posts: 0, fail: 0 };
globalThis.fetch = async (url, opts = {}) => {
  const path = String(url).replace('https://api.github.com', '');
  const method = opts.method || 'GET';
  const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => JSON.stringify(body) });
  if (gh.fail) return reply(gh.fail, {});
  const file = () => ({ 'roadmap-progress.json': { content: gh.content } });
  if (path === '/user') return reply(200, { login: 'tester' });
  if (path.startsWith('/gists?')) return reply(200, gh.content === null ? [] : [{ id: 'g1', html_url: 'https://gist/g1', files: file() }]);
  if (path === '/gists/g1' && method === 'GET') return gh.content === null ? reply(404, {}) : reply(200, { id: 'g1', html_url: 'https://gist/g1', files: file() });
  if (path === '/gists/g1' && method === 'PATCH') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; gh.patches.push(JSON.parse(gh.content)); return reply(200, { id: 'g1', html_url: 'https://gist/g1' }); }
  if (path === '/gists' && method === 'POST') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; gh.posts += 1; return reply(201, { id: 'g1', html_url: 'https://gist/g1' }); }
  return reply(404, {});
};

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');
const Y = await import('../src/roadmap/sync.js');
const M = await import('../src/roadmap/challengeMerge.js');
const { sha256 } = await import('../src/roadmap/sha256.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const cur = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), read('practice.json')).curriculum;
S.initStore(cur);
const KEY = 'roadmap-progress';
const CH1 = cur.challenges.find((c) => c.id === 'CH1');

// ── Builders (clean attempts, as sanitize would produce them) ──
const at = (m) => new Date(Date.UTC(2026, 11, 10, 10, m)).toISOString();
const sub = (o = {}) => ({ id: 'a1', startedAt: at(0), editedAt: at(30), submittedAt: at(30), answer: 'A', scores: {}, afterReveal: false, ...o });
const draft = (o = {}) => ({ id: 'a1', startedAt: at(0), editedAt: at(10), submittedAt: null, answer: 'd', scores: {}, afterReveal: false, ...o });
const none = { challengeConflicts: [], challengeOverflow: [] };
const st = (attempts = [], archived = none, cid = 'CH1') => ({ challenges: attempts.length ? { [cid]: { attempts } } : {}, archived });
const M2 = (a, b) => M.mergeChallengeState(a, b);
const keys = (m) => [m.archived.challengeConflicts.map((e) => e.key).sort(), m.archived.challengeOverflow.map((e) => e.key).sort()];
const ids = (m, cid = 'CH1') => (m.challenges[cid]?.attempts || []).map((a) => a.id);
const permutations = (xs) => (xs.length < 2 ? [xs] : xs.flatMap((x, i) => permutations([...xs.slice(0, i), ...xs.slice(i + 1)]).map((p) => [x, ...p])));

// Store helpers: start every store test from an empty, disconnected browser.
// updated stamps have millisecond resolution: wait for the next one, so a change is never mistaken for none
const tick = () => { const t = Date.now(); while (Date.now() === t); };
const upd = (fn, o) => { tick(); S.update(fn, o); };
// A brand-new browser. resetProgress now leaves a reset tombstone (Task 10), so tests that only need an empty store clear it.
const blank = () => { S.resetProgress(); S.__clearTombstoneForTest(); };
const fresh = () => {
  Y.disconnect();
  quotaFull = false;
  gh.content = null; gh.patches = []; gh.posts = 0; gh.fail = 0;
  blank();
  storage.delete('roadmap-sync');
  S.retrySave();
  upd((d) => { d.meta.weeklyHours = 14; }); // a first change, so this browser has an updated stamp
};
const give = (cid, attempts, archived) => upd((d) => { d.challenges = { ...d.challenges, [cid]: { attempts } }; if (archived) d.archived = { ...d.archived, ...archived }; });
const fireStorage = () => handlers.storage.forEach((fn) => fn({ key: KEY }));
const remoteDoc = (over = {}) => ({ ...S.sanitize(null, cur), updated: '2026-12-12T12:00:00.000Z', ...over });

test('SHA-256 in pure JS equals the platform digest (ASCII, empty, multi-block and non-ASCII input)', () => {
  for (const t of ['', 'abc', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'a'.repeat(1000), 'naïve café – 日本語 🙂']) {
    assert.equal(sha256(t), createHash('sha256').update(t, 'utf8').digest('hex'), JSON.stringify(t.slice(0, 20)));
  }
});

// ───────────── Schema 3 ─────────────
test('S3-1 a schema-2 import yields schema 4, no challenges and empty archives', () => {
  fresh();
  const { next } = S.inspectBackup(fixture('schema2-full.json'), cur);
  assert.equal(next.schema, 4);
  assert.deepEqual(next.challenges, {});
  assert.deepEqual(next.archived.challengeConflicts, []);
  assert.deepEqual(next.archived.challengeOverflow, []);
});

test('S3-1b a schema-2 import on a device with 3 attempts keeps all 3, and the summary says so', () => {
  fresh();
  give('CH1', [sub({ id: 'x1', startedAt: at(1) }), sub({ id: 'x2', startedAt: at(2) }), draft({ id: 'x3', startedAt: at(3) })]);
  const { next, summary } = S.inspectBackup(fixture('schema2-full.json'), cur);
  assert.ok(summary.challengeNotes.includes('kept your 3 challenge attempts'), summary.challengeNotes.join('|'));
  S.applyBackup(next);
  assert.deepEqual(ids(S.getProgress()), ['x1', 'x2', 'x3']);
});

test('S3-2 a schema-2 fixture after migration: comps, projects, sessions, ladder, prefs and the rest equal their schema-2 sanitized values', () => {
  const was = fixture('p1p5-baseline.json').progress['schema2-full'].sanitized;
  const now = S.inspectBackup(fixture('schema2-full.json'), cur).next;
  for (const k of ['comps', 'projects', 'sessions', 'ladder', 'prefs', 'resources', 'topics', 'focus', 'pillarBaseline', 'meta']) assert.equal(JSON.stringify(now[k]), JSON.stringify(was[k]), k);
  const { challengeConflicts, challengeOverflow, ...competencyArchive } = now.archived;
  assert.equal(JSON.stringify(competencyArchive), JSON.stringify(was.archived));
  assert.equal(Object.keys(now.comps).length > 0 && Object.keys(now.projects).length > 0, true, 'the fixture has real content');
});

test('S3-4 a schema-2 file found in this browser loads as schema 4 and survives the next save with every competency, project, session and preference intact', () => {
  fresh();
  const raw = fixture('schema2-full.json');
  assert.equal(raw.schema, 2);
  storage.set(KEY, JSON.stringify(raw)); // what a browser that last ran v1.3 holds
  fireStorage();
  const was = fixture('p1p5-baseline.json').progress['schema2-full'].sanitized;
  assert.equal(S.getProgress().schema, 4);
  upd((d) => { d.meta.weeklyHours = 15; }); // the first save after the upgrade
  const saved = JSON.parse(storage.get(KEY));
  assert.equal(saved.schema, 4);
  for (const k of ['comps', 'projects', 'sessions', 'ladder', 'prefs', 'resources', 'topics', 'focus']) assert.equal(JSON.stringify(saved[k]), JSON.stringify(was[k]), k);
  assert.deepEqual(saved.challenges, {});
});

test('S3-3 a schema-3 export, import and export again is byte-identical in challenges and both archives', () => {
  fresh();
  const a = M2(st([sub({ answer: 'A' }), sub({ id: 'a2', startedAt: at(5), submittedAt: null, answer: 'd2', editedAt: at(6) })]), st([sub({ answer: 'B' })]));
  assert.ok(a.archived.challengeConflicts.length === 1);
  give('CH1', a.challenges.CH1.attempts, a.archived);
  const parts = (s) => JSON.stringify([s.challenges, s.archived.challengeConflicts, s.archived.challengeOverflow]);
  const exported = JSON.parse(JSON.stringify({ ...S.getProgress(), exported: 'x' }));
  const once = S.inspectBackup(exported, cur).next;
  const twice = S.inspectBackup(JSON.parse(JSON.stringify(once)), cur).next;
  assert.equal(parts(once), parts(S.getProgress()));
  assert.equal(parts(twice), parts(once));
});

// ───────────── Merge rules ─────────────
test('MG-3 two submissions with different answers: one kept, the other archived as submission and restorable', () => {
  const m = M2(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  assert.equal(m.challenges.CH1.attempts.length, 1);
  assert.equal(m.archived.challengeConflicts.length, 1);
  const e = m.archived.challengeConflicts[0];
  assert.equal(e.kind, 'submission');
  const kept = m.challenges.CH1.attempts[0].answer;
  assert.notEqual(e.attempt.answer, kept);
  assert.deepEqual([kept, e.attempt.answer].sort(), ['A', 'B']);
  const p = structuredClone({ challenges: m.challenges, archived: m.archived });
  const r = L.restoreConflict(p, e.key, at(59));
  assert.equal(r.attemptId, `r-${e.key.slice(0, 12)}`);
  assert.equal(p.challenges.CH1.attempts.find((a) => a.id === r.attemptId).answer, e.attempt.answer);
});

test('MG-4 the same submission scored differently: the later scoredAt wins, the whole other mutable part is archived as review and restorable', () => {
  const base = { review: [{ index: 0, note: 'first' }] };
  const A = sub({ ...base, scores: { x: 50 }, scoredAt: at(40) });
  const B = sub({ review: [{ index: 0, note: 'second' }], scores: { x: 70 }, scoredAt: at(45) });
  const m = M2(st([A]), st([B]));
  assert.deepEqual(m.challenges.CH1.attempts[0].scores, { x: 70 });
  assert.equal(m.archived.challengeConflicts.length, 1);
  const e = m.archived.challengeConflicts[0];
  assert.equal(e.kind, 'review');
  assert.deepEqual(e.attempt, { id: 'a1', scores: { x: 50 }, review: [{ index: 0, note: 'first' }], scoredAt: at(40) });
  const p = structuredClone({ challenges: m.challenges, archived: m.archived });
  assert.deepEqual(L.restoreConflict(p, e.key, at(59)), { attemptId: 'a1' });
  const a = p.challenges.CH1.attempts[0];
  assert.deepEqual(a.scores, { x: 50 });
  assert.deepEqual(a.review, [{ index: 0, note: 'first' }]);
  assert.equal(a.scoredAt, at(59)); // restoring is an edit, so it carries a new scoredAt and wins the next merge
  assert.equal(p.archived.challengeConflicts.length, 2, 'the replaced scores were archived first');
  assert.ok(p.archived.challengeConflicts.some((x) => x.key === e.key), 'the restored entry is kept');
});

test("MG-4b the archive kinds are exactly submission, draft and review; 'scores' is never a kind", () => {
  assert.deepEqual(M.ARCHIVE_KINDS, ['submission', 'draft', 'review']);
  for (const f of ['challengeMerge.js', 'logic.js', 'store.js']) assert.doesNotMatch(fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8'), /kind:\s*['"]scores['"]/, f);
  const seen = new Set();
  const cases = [[st([draft()]), st([draft({ answer: 'e', editedAt: at(12) })])], [st([draft()]), st([sub({ answer: 'other' })])], [st([sub()]), st([sub({ answer: 'Z' })])], [st([sub({ scores: { x: 1 }, scoredAt: at(40) })]), st([sub({ scores: { x: 2 }, scoredAt: at(41) })])]];
  for (const [a, b] of cases) for (const e of M2(a, b).archived.challengeConflicts) seen.add(e.kind);
  assert.deepEqual([...seen].sort(), ['draft', 'review', 'submission']);
});

test('MG-5 a draft against a submitted version with the same content: the submitted one is kept, nothing archived', () => {
  const m = M2(st([draft({ answer: 'A' })]), st([sub({ answer: 'A' })]));
  assert.equal(m.challenges.CH1.attempts[0].submittedAt, at(30));
  assert.deepEqual(keys(m), [[], []]);
});

test('MG-6 overflow survives a further merge, with no duplicates', () => {
  const a = Array.from({ length: 7 }, (_, i) => sub({ id: `a${i}`, startedAt: at(2 * i), submittedAt: at(2 * i + 1) }));
  const b = Array.from({ length: 6 }, (_, i) => sub({ id: `b${i}`, startedAt: at(2 * i + 1), submittedAt: at(2 * i + 2) }));
  const m1 = M2(st(a), st(b));
  assert.equal(m1.challenges.CH1.attempts.length, 10);
  assert.equal(m1.archived.challengeOverflow.length, 3);
  const third = M2(m1, st(a)); // a third device that holds the first device's attempts
  assert.deepEqual(keys(third), keys(m1));
  assert.equal(third.archived.challengeOverflow.length, 3);
  assert.deepEqual(keys(M2(st(a), m1)), keys(m1));
  assert.deepEqual(keys(M2(M2(m1, st(b)), third)), keys(m1));
});

test('MG-7 archives survive export, import and sync: 2 conflicts and 3 overflow entries stay 5', async () => {
  fresh();
  const many = Array.from({ length: 13 }, (_, i) => sub({ id: `m${i}`, startedAt: at(i), submittedAt: at(i + 1) }));
  const m = M2(M2(st(many), st([sub({ id: 'm0', startedAt: at(0), submittedAt: at(1), answer: 'other' })])), st([draft({ id: 'm5', startedAt: at(5), editedAt: at(50) })], none));
  // 13 attempts -> 3 overflow; m0 is among the overflowed, so build the conflicts on the kept ones instead
  const kept = M2(st(m.challenges.CH1.attempts), st([{ ...m.challenges.CH1.attempts[4], answer: 'rival' }, { ...m.challenges.CH1.attempts[5], answer: 'rival2' }]));
  const full = M2(kept, { challenges: {}, archived: { challengeConflicts: [], challengeOverflow: m.archived.challengeOverflow } });
  assert.equal(full.archived.challengeConflicts.length, 2);
  assert.equal(full.archived.challengeOverflow.length, 3);
  give('CH1', full.challenges.CH1.attempts, full.archived);
  const total = (s) => s.archived.challengeConflicts.length + s.archived.challengeOverflow.length;
  assert.equal(total(S.getProgress()), 5);
  const exported = JSON.parse(JSON.stringify(S.getProgress()));
  blank();
  assert.equal(total(S.getProgress()), 0);
  S.applyBackup(S.inspectBackup(exported, cur).next); // import on a fresh device
  assert.equal(total(S.getProgress()), 5);
  await Y.connect('tok'); // sync it up, then bring it to another fresh device
  assert.equal(JSON.parse(gh.content).archived.challengeConflicts.length + JSON.parse(gh.content).archived.challengeOverflow.length, 5);
  Y.disconnect(); blank(); storage.delete('roadmap-sync');
  await Y.connect('tok');
  assert.equal(total(S.getProgress()), 5);
});

test('MG-8 idempotent and commutative', () => {
  const pairs = [
    [st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })])],
    [st([draft()]), st([draft({ answer: 'e', editedAt: at(12) })])],
    [st([sub({ scores: { x: 1 }, scoredAt: at(40) })]), st([sub({ scores: { x: 2 }, scoredAt: at(41) })])],
    [st([sub({ id: 'p' })]), st([sub({ id: 'q', startedAt: at(1) })], none, 'CH2')],
  ];
  for (const [a, b] of pairs) {
    const ab = M2(a, b);
    assert.deepEqual(M2(b, a), ab, 'commutative');
    assert.deepEqual(M2(ab, b), ab, 'idempotent (b again)');
    assert.deepEqual(M2(ab, a), ab, 'idempotent (a again)');
    assert.deepEqual(M2(ab, ab), ab);
  }
});

test('MG-9 applyBackup with a schema-3 backup that lacks this device\'s submitted attempt keeps it', () => {
  fresh();
  give('CH1', [sub({ id: 'mine' })]);
  const backup = { ...S.sanitize(null, cur), challenges: { CH1: { attempts: [sub({ id: 'theirs', startedAt: at(3) })] } } };
  S.applyBackup(S.inspectBackup(JSON.parse(JSON.stringify(backup)), cur).next);
  assert.deepEqual(ids(S.getProgress()), ['mine', 'theirs']);
});

test('MG-10 equal submittedAt, different answers: the same result in both orders; the smaller imm wins; the other is archived', () => {
  const A = sub({ answer: 'one' });
  const B = sub({ answer: 'two' });
  const imm = (x) => M.hashOf({ id: x.id, startedAt: x.startedAt, submittedAt: x.submittedAt, answer: x.answer });
  const ab = M2(st([A]), st([B]));
  assert.deepEqual(M2(st([B]), st([A])), ab);
  const [win, lose] = imm(A) < imm(B) ? [A, B] : [B, A];
  assert.equal(ab.challenges.CH1.attempts[0].answer, win.answer);
  assert.equal(ab.archived.challengeConflicts[0].kind, 'submission');
  assert.equal(ab.archived.challengeConflicts[0].attempt.answer, lose.answer);
});

test('MG-11 concurrent drafts: the later editedAt wins (a tie goes to the smaller hash), the loser is archived as draft, in any order', () => {
  const A = draft({ answer: 'a', editedAt: at(10) });
  const B = draft({ answer: 'b', editedAt: at(20) });
  const m = M2(st([A]), st([B]));
  assert.equal(m.challenges.CH1.attempts[0].answer, 'b');
  assert.deepEqual(m.archived.challengeConflicts.map((e) => [e.kind, e.attempt.answer]), [['draft', 'a']]);
  assert.deepEqual(M2(st([B]), st([A])), m);
  const T1 = draft({ answer: 'a', editedAt: at(10) });
  const T2 = draft({ answer: 'b', editedAt: at(10) });
  const tie = M2(st([T1]), st([T2]));
  assert.deepEqual(M2(st([T2]), st([T1])), tie);
  assert.equal(tie.challenges.CH1.attempts[0].answer, M.hashOf(T1) < M.hashOf(T2) ? 'a' : 'b');
  assert.equal(tie.archived.challengeConflicts[0].kind, 'draft');
});

test('MG-12 different review notes with the same scores: the later scoredAt wins, the other notes are archived as review', () => {
  const A = sub({ scores: { x: 60 }, review: [{ index: 0, note: 'old note' }], scoredAt: at(40) });
  const B = sub({ scores: { x: 60 }, review: [{ index: 0, note: 'new note' }], scoredAt: at(50) });
  const m = M2(st([A]), st([B]));
  assert.equal(m.challenges.CH1.attempts[0].review[0].note, 'new note');
  assert.equal(m.archived.challengeConflicts[0].kind, 'review');
  assert.equal(m.archived.challengeConflicts[0].attempt.review[0].note, 'old note');
  assert.deepEqual(M2(st([B]), st([A])), m);
});

test('MG-17 scoring over an unscored copy archives nothing; a losing review with real scores or notes is still archived', () => {
  const plain = sub();
  const scored = sub({ scores: { x: 70 }, review: [{ index: 0, note: 'n' }], scoredAt: at(45) });
  for (const empty of [plain, sub({ scores: {} }), sub({ review: [] }), sub({ review: [{ index: 0, note: '  ' }] })]) {
    const ab = M2(st([empty]), st([scored]));
    assert.deepEqual(ab.challenges.CH1.attempts[0].scores, { x: 70 }, 'the scores win');
    assert.deepEqual(keys(ab), [[], []], 'nothing archived');
    assert.deepEqual(M2(st([scored]), st([empty])), ab, 'commutative');
    assert.deepEqual(M2(ab, st([empty])), ab, 'idempotent');
  }
  // the reverse: the loser has something recorded, so it is archived as before
  for (const real of [sub({ scores: { x: 1 }, scoredAt: at(40) }), sub({ review: [{ index: 0, note: 'real' }], scoredAt: at(40) }), sub({ scores: { x: 1 } })]) {
    const m = M2(st([real]), st([scored]));
    assert.equal(m.archived.challengeConflicts.length, 1);
    assert.equal(m.archived.challengeConflicts[0].kind, 'review');
    assert.deepEqual(M2(st([scored]), st([real])), m);
  }
});

test('MG-13 three devices, all six orderings of three different submissions: identical attempts and identical archive keys', () => {
  const V = [sub({ answer: 'A' }), sub({ answer: 'B', submittedAt: at(29) }), sub({ answer: 'C', submittedAt: at(29) })].map((x) => st([x]));
  const results = [];
  for (const [x, y, z] of permutations(V)) { results.push(M2(M2(x, y), z)); results.push(M2(x, M2(y, z))); }
  assert.equal(results.length, 12);
  for (const r of results) { assert.deepEqual(r.challenges, results[0].challenges); assert.deepEqual(keys(r), keys(results[0])); }
  assert.equal(results[0].archived.challengeConflicts.length, 2);
});

test('MG-14 a draft edited after another device submitted: the submitted version wins and the draft text is archived as draft', () => {
  const m = M2(st([draft({ answer: 'my later edits', editedAt: at(50) })]), st([sub({ answer: 'submitted text' })]));
  assert.equal(m.challenges.CH1.attempts[0].answer, 'submitted text');
  assert.deepEqual(m.archived.challengeConflicts.map((e) => [e.kind, e.attempt.answer]), [['draft', 'my later edits']]);
});

test('LC-17 attempts with a missing editedAt or scoredAt merge the same in both orders (missing sorts earliest, the hash breaks ties)', () => {
  const noEdit = (o) => { const { editedAt, ...rest } = draft(o); return rest; };
  const noScored = (o) => sub({ scores: { x: 1 }, ...o });
  for (const [a, b] of [
    [noEdit({ answer: 'a' }), noEdit({ answer: 'b' })],
    [noEdit({ answer: 'a' }), draft({ answer: 'b', editedAt: at(3) })],
    [noScored({ review: [{ index: 0, note: 'p' }] }), noScored({ review: [{ index: 0, note: 'q' }] })],
    [noScored({ review: [{ index: 0, note: 'p' }] }), noScored({ review: [{ index: 0, note: 'q' }], scoredAt: at(41) })],
  ]) {
    assert.deepEqual(M2(st([a]), st([b])), M2(st([b]), st([a])));
    assert.equal(M2(st([a]), st([b])).archived.challengeConflicts.length, 1);
  }
  const earliest = M2(st([noEdit({ answer: 'a' })]), st([draft({ answer: 'b', editedAt: at(3) })]));
  assert.equal(earliest.challenges.CH1.attempts[0].answer, 'b', 'a present editedAt beats a missing one');
});

// ───────────── Paths ─────────────
test('PATH-2 another tab saved without this tab\'s new attempt: it is kept, and the merged state is saved back', () => {
  fresh();
  give('CH1', [sub({ id: 'here' })]);
  const other = S.sanitize(null, cur); // tab B's copy: no attempt, a different focus
  other.focus = ['SF-02'];
  storage.set(KEY, JSON.stringify(other));
  fireStorage();
  assert.deepEqual(S.getProgress().focus, ['SF-02'], 'the other tab\'s change came through');
  assert.deepEqual(ids(S.getProgress()), ['here']);
  assert.deepEqual(ids(JSON.parse(storage.get(KEY))), ['here'], 'the stored value holds the attempt again');
});

test('PATH-3 undo keeps an attempt made after the snapshot', () => {
  fresh();
  upd((d) => { d.focus = ['SF-02']; }, { undo: true });
  give('CH1', [sub({ id: 'later' })]);
  S.undo();
  assert.deepEqual(S.getProgress().focus, []);
  assert.deepEqual(ids(S.getProgress()), ['later']);
});

test('PATH-4 pull: a local, synced attempt absent from the remote stays, and the state is marked for the next push', async () => {
  fresh();
  give('CH1', [sub({ id: 'x' })]);
  await Y.connect('tok');
  assert.equal(gh.posts, 1);
  gh.content = JSON.stringify(remoteDoc({ updated: '2030-01-01T00:00:00.000Z', challenges: { CH1: { attempts: [sub({ id: 'y', startedAt: at(3) })] } } }));
  await Y.syncNow({ quiet: false });
  assert.deepEqual(ids(S.getProgress()), ['x', 'y']);
  assert.notEqual(S.getProgress().updated, '2030-01-01T00:00:00.000Z', 'marked changed');
  assert.equal(gh.patches.length, 0, 'the pull itself wrote nothing');
  await Y.syncNow({ quiet: false });
  assert.equal(gh.patches.length, 1);
  assert.deepEqual(gh.patches[0].challenges.CH1.attempts.map((a) => a.id), ['x', 'y']);
});

test('PATH-5 push (keep this browser\'s after a conflict): the payload holds the local and the remote attempts', async () => {
  fresh();
  await Y.connect('tok'); // an empty remote, now in step
  give('CH1', [sub({ id: 'local1' })]);
  gh.content = JSON.stringify(remoteDoc({ updated: '2031-01-01T00:00:00.000Z', challenges: { CH1: { attempts: [sub({ id: 'remote1', startedAt: at(2) })] } } }));
  Y.setConflictResolver(async () => 'local');
  await Y.syncNow({ quiet: false });
  assert.deepEqual(gh.patches[0].challenges.CH1.attempts.map((a) => a.id), ['local1', 'remote1']);
  assert.deepEqual(ids(S.getProgress()), ['local1', 'remote1'], 'stored locally too');
  Y.setConflictResolver(null);
});

test('PATH-6 clear all progress, then Undo: challenges and archives are fully restored', () => {
  fresh();
  const m = M2(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  give('CH1', m.challenges.CH1.attempts, m.archived);
  const before = JSON.stringify([S.getProgress().challenges, S.getProgress().archived]);
  S.resetProgress();
  assert.deepEqual(S.getProgress().challenges, {});
  S.undo();
  assert.equal(JSON.stringify([S.getProgress().challenges, S.getProgress().archived]), before);
});

// ───────────── Sync across versions ─────────────
test('SY-4 two current devices: A records and syncs, B pulls, and B\'s challenges and archives equal A\'s', async () => {
  fresh();
  const m = M2(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  give('CH1', m.challenges.CH1.attempts, m.archived);
  await Y.connect('tok');
  const a = S.getProgress();
  Y.disconnect(); blank(); storage.delete('roadmap-sync'); // B: a fresh browser
  await Y.connect('tok');
  const b = S.getProgress();
  assert.equal(JSON.stringify([b.challenges, b.archived]), JSON.stringify([a.challenges, a.archived]));
  assert.equal(b.archived.challengeConflicts.length, 1);
});

test('SY-5 an old app meets a schema-4 remote: inspectSynced throws, syncNow ends in error with no PATCH and the sync stamp unchanged', async () => {
  fresh();
  give('CH1', [sub({ id: 'x' })]);
  await Y.connect('tok');
  const stamp = () => JSON.parse(storage.get('roadmap-sync')).synced;
  const before = stamp();
  const patchesBefore = gh.patches.length;
  assert.equal(JSON.parse(gh.content).schema, 4);
  S.__setSchemaForTest(2);
  try {
    assert.throws(() => S.inspectSynced(JSON.parse(gh.content)), /newer version/);
    upd((d) => { d.focus = ['SF-02']; }); // a local change: this is the push case
    let state;
    const off = Y.useSync; // status is read through the module's snapshot
    await Y.syncNow({ quiet: false });
    assert.equal(gh.patches.length, patchesBefore, 'no PATCH');
    assert.equal(stamp(), before, 'synced stamp unchanged');
    assert.deepEqual(S.getProgress().focus, ['SF-02'], 'local data intact');
    assert.equal(S.getDurability().remote, 'failed');
    void state; void off;
  } finally { S.__setSchemaForTest(4); }
});

test('SY-7 an app that only knows schema 3 meets a schema-4 remote: inspectSynced throws, syncNow ends in error with no PATCH, the sync stamp and the local data unchanged', async () => {
  fresh();
  give('CH1', [sub({ id: 'x' })]);
  await Y.connect('tok');
  const stamp = () => JSON.parse(storage.get('roadmap-sync')).synced;
  const before = stamp();
  const patchesBefore = gh.patches.length;
  assert.equal(JSON.parse(gh.content).schema, 4);
  S.__setSchemaForTest(3);
  try {
    assert.throws(() => S.inspectSynced(JSON.parse(gh.content)), /newer version/);
    upd((d) => { d.focus = ['SF-02']; }); // a local change: this is the push case
    await Y.syncNow({ quiet: false });
    assert.equal(gh.patches.length, patchesBefore, 'no PATCH');
    assert.equal(stamp(), before, 'synced stamp unchanged');
    assert.deepEqual(S.getProgress().focus, ['SF-02'], 'local data intact');
    assert.equal(S.getDurability().remote, 'failed');
  } finally { S.__setSchemaForTest(4); }
});

test('SY-6 an old device with local changes meets a remote that moved to schema 4: conflict, the throw, no PATCH, local data intact; a push is allowed only against its own schema-2 write', async () => {
  fresh();
  give('CH1', [sub({ id: 'x' })]);
  await Y.connect('tok');
  const synced = JSON.parse(storage.get('roadmap-sync')).synced;
  // (a) another device moved the remote on, in schema 4; this old device also changed
  gh.content = JSON.stringify(remoteDoc({ updated: '2032-01-01T00:00:00.000Z' }));
  S.__setSchemaForTest(2);
  let asked = 0;
  Y.setConflictResolver(async () => { asked += 1; return 'local'; });
  try {
    upd((d) => { d.focus = ['SF-03']; });
    const patches = gh.patches.length;
    await Y.syncNow({ quiet: false });
    assert.equal(asked, 0, 'it never reaches the question: reading the newer copy throws first');
    assert.equal(gh.patches.length, patches);
    assert.deepEqual(S.getProgress().focus, ['SF-03']);
    assert.equal(JSON.parse(storage.get('roadmap-sync')).synced, synced);
    // (b) the push case: the remote is unchanged since the last sync and holds this device's own schema-2 write
    gh.content = JSON.stringify({ ...JSON.parse(JSON.stringify(S.getProgress())), updated: synced, schema: 2 });
    await Y.syncNow({ quiet: false });
    assert.equal(gh.patches.length, patches + 1, 'pushed over its own schema-2 write');
  } finally { S.__setSchemaForTest(4); Y.setConflictResolver(null); }
});

// ───────────── A browser that cannot save ─────────────
const banner = () => S.durabilityBanner(S.getDurability());

test('Q-1 a full quota: the session keeps working in memory, the banner says not saved anywhere, and sync still pushes', async () => {
  fresh();
  await Y.connect('tok');
  quotaFull = true;
  upd((d) => { d.focus = ['SF-02']; });
  assert.deepEqual(S.getProgress().focus, ['SF-02'], 'in-memory state kept');
  const d = S.getDurability();
  assert.equal(d.local, 'failed');
  assert.equal(d.unsaved, true);
  assert.match(banner(), /not saved anywhere yet/);
  await Y.syncNow({ quiet: false });
  assert.equal(gh.patches.length, 1, 'syncNow pushed');
  assert.deepEqual(gh.patches[0].focus, ['SF-02']);
});

test('Q-2 local and remote both fail: still unsaved, the banner says so, and a beforeunload listener asks before leaving', async () => {
  fresh();
  await Y.connect('tok');
  quotaFull = true;
  gh.fail = 503;
  upd((d) => { d.focus = ['SF-02']; });
  await Y.syncNow({ quiet: false });
  assert.equal(S.getDurability().unsaved, true);
  assert.equal(S.getDurability().remote, 'failed');
  assert.match(banner(), /not saved anywhere yet/);
  assert.equal(handlers.beforeunload?.size, 1);
  let prevented = false;
  const ev = { preventDefault() { prevented = true; }, returnValue: undefined };
  const out = [...handlers.beforeunload][0](ev);
  assert.ok(prevented);
  assert.equal(ev.returnValue, '');
  assert.equal(out, '');
});

test('Q-3 retry: free the quota and press Try saving again; saved, no banner, the listener is removed', async () => {
  fresh();
  quotaFull = true;
  upd((d) => { d.focus = ['SF-02']; });
  assert.equal(handlers.beforeunload?.size, 1);
  quotaFull = false;
  assert.equal(S.retrySave(), true);
  const d = S.getDurability();
  assert.equal(d.local, 'saved');
  assert.equal(d.unsaved, false);
  assert.equal(banner(), null);
  assert.equal(handlers.beforeunload.size, 0);
});

test('Q-3b saving is also retried on every later change', () => {
  fresh();
  quotaFull = true;
  upd((d) => { d.focus = ['SF-02']; });
  assert.equal(S.getDurability().local, 'failed');
  quotaFull = false;
  upd((d) => { d.focus = ['SF-03']; });
  assert.equal(S.getDurability().local, 'saved');
  assert.equal(S.getDurability().unsaved, false);
  assert.deepEqual(JSON.parse(storage.get(KEY)).focus, ['SF-03']);
});

test('Q-4 the remote rescues: local fails, sync succeeds; the banner says saved to GitHub, not in this browser, and nothing is unsaved', async () => {
  fresh();
  await Y.connect('tok');
  quotaFull = true;
  upd((d) => { d.focus = ['SF-02']; });
  assert.match(banner(), /not saved anywhere yet/);
  await Y.syncNow({ quiet: false });
  const d = S.getDurability();
  assert.equal(d.local, 'failed');
  assert.equal(d.remote, 'synced');
  assert.equal(d.unsaved, false);
  assert.equal(banner(), 'Saved to GitHub, but not in this browser (storage is full).');
  assert.match(S.getToast()?.text || '', /Saved to GitHub/);
  assert.equal(handlers.beforeunload.size, 0, 'nothing to warn about any more');
});

test('Q-5 the export rescues: local fails, the export completes; the toast appears and nothing is unsaved until the next change', () => {
  fresh();
  quotaFull = true;
  upd((d) => { d.focus = ['SF-02']; });
  assert.equal(S.getDurability().unsaved, true);
  S.exportProgress();
  assert.match(S.getToast()?.text || '', /Backup exported/);
  assert.equal(S.getDurability().unsaved, false);
  upd((d) => { d.focus = ['SF-03']; });
  assert.equal(S.getDurability().unsaved, true);
});

test('size: the stored size is reported, and the warning point is 4 MB', () => {
  assert.equal(S.SIZE_WARN_BYTES, 4 * 1024 * 1024);
  assert.ok(S.storedSize() > 100);
});

test('MG-15 no silent cap: 70 valid challenge ids, some beyond the 10-attempt limit, survive sanitize, export then import, and a sync merge', async () => {
  fresh();
  const raw = { challenges: {} };
  let total = 0;
  for (let i = 0; i < 70; i += 1) {
    const n = i < 5 ? 13 : 2;
    raw.challenges[`X${String(i).padStart(3, '0')}`] = { attempts: Array.from({ length: n }, (_, k) => sub({ id: `a${k}`, startedAt: at(k), submittedAt: at(k + 1) })) };
    total += n;
  }
  const count = (s) => Object.values(s.challenges).reduce((n, c) => n + c.attempts.length, 0) + s.archived.challengeOverflow.length;
  const clean = S.sanitize({ ...S.sanitize(null, cur), ...raw }, cur);
  assert.equal(Object.keys(clean.challenges).length, 70);
  assert.equal(count(clean), total);
  assert.equal(clean.archived.challengeOverflow.length, 15);
  S.applyBackup(S.inspectBackup(JSON.parse(JSON.stringify(clean)), cur).next);
  assert.equal(Object.keys(S.getProgress().challenges).length, 70);
  assert.equal(count(S.getProgress()), total);
  const merged = M2(S.getProgress(), clean);
  assert.equal(Object.keys(merged.challenges).length, 70);
  assert.equal(count(merged), total);
  await Y.connect('tok');
  Y.disconnect(); blank(); storage.delete('roadmap-sync');
  await Y.connect('tok');
  assert.equal(Object.keys(S.getProgress().challenges).length, 70);
  assert.equal(count(S.getProgress()), total);
});

test('MG-16 the documented archive edge case: a losing draft identical to the final winner is archived or not by merge order; attempts never differ', () => {
  const D = draft({ answer: 'same', editedAt: at(10) });
  const D2 = draft({ answer: 'other', editedAt: at(20) });
  const Sx = sub({ answer: 'same' });
  const [a, b, c] = [st([D]), st([D2]), st([Sx])];
  const left = M2(M2(a, b), c);
  const right = M2(a, M2(b, c));
  assert.deepEqual(left.challenges, right.challenges, 'attempts are order-independent');
  assert.equal(left.challenges.CH1.attempts[0].answer, 'same');
  const lk = new Set(keys(left)[0]);
  const rk = new Set(keys(right)[0]);
  const onlyLeft = [...lk].filter((k) => !rk.has(k));
  const onlyRight = [...rk].filter((k) => !lk.has(k));
  assert.deepEqual(onlyRight, []);
  assert.equal(onlyLeft.length, 1, 'exactly one redundant entry');
  const extra = left.archived.challengeConflicts.find((e) => e.key === onlyLeft[0]);
  assert.equal(extra.kind, 'draft');
  assert.equal(extra.attempt.answer, 'same', 'its content equals the winner\'s, so nothing is lost');
  assert.ok(right.archived.challengeConflicts.some((e) => e.attempt.answer === 'other'), 'the genuinely different draft is archived in both');
  assert.deepEqual(M2(b, a), M2(a, b), 'still commutative');
});
