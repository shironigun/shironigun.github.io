// Plan A, Task 14: the release rehearsals, run as automated tests because nobody uses the roadmap yet and there is no
// real export to copy. Both use the live (practice.json "live": true) curriculum.
//   RL-2  migration rehearsal: the realistic v1.3 (schema 2) export goes through the real load, export and import
//         paths; every P1-P5 entry is unchanged, it is schema 3 with empty challenges, and export, import, export is
//         byte-identical apart from three named timestamps.
//   RL-3  sync rehearsal: two (and for some scenarios three) simulated browsers, each with its own stand-in storage and
//         its own sync instance, sharing one mock gist. SY-4, MG-3, MG-4, MG-6 and MG-7 run end to end through
//         syncNow and connect, not just through the pure merge.
// Run: npm test
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// ── Browser stand-ins: localStorage always points at the storage of whichever simulated browser is current ──
const scratch = { name: 'scratch', map: new Map() };
let current = scratch;
globalThis.localStorage = {
  getItem: (k) => (current.map.has(k) ? current.map.get(k) : null),
  setItem: (k, v) => { current.map.set(k, String(v)); },
  removeItem: (k) => current.map.delete(k),
};
const handlers = {};
globalThis.window = { addEventListener: (t, fn) => { (handlers[t] ||= new Set()).add(fn); }, removeEventListener: (t, fn) => { handlers[t]?.delete(fn); } };
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };
mock.timers.enable({ apis: ['setTimeout'] });
// The real exportProgress builds a Blob and a download link: capture the Blob, so the test reads the real export.
let lastBlob = null;
const realCreate = URL.createObjectURL;
URL.createObjectURL = (b) => { lastBlob = b; return realCreate.call(URL, b); };
URL.revokeObjectURL = () => {};

// One mock GitHub gist shared by every browser.
const gh = { content: null, patches: [] };
globalThis.fetch = async (url, opts = {}) => {
  const path = String(url).replace('https://api.github.com', '');
  const method = opts.method || 'GET';
  const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => JSON.stringify(body) });
  const file = () => ({ 'roadmap-progress.json': { content: gh.content } });
  if (path === '/user') return reply(200, { login: 'tester' });
  if (path.startsWith('/gists?')) return reply(200, gh.content === null ? [] : [{ id: 'g1', html_url: 'https://gist/g1', files: file() }]);
  if (path === '/gists/g1' && method === 'GET') return gh.content === null ? reply(404, {}) : reply(200, { id: 'g1', html_url: 'https://gist/g1', files: file() });
  if (path === '/gists/g1' && method === 'PATCH') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; gh.patches.push(JSON.parse(gh.content)); return reply(200, { id: 'g1', html_url: 'https://gist/g1' }); }
  if (path === '/gists' && method === 'POST') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; return reply(201, { id: 'g1', html_url: 'https://gist/g1' }); }
  return reply(404, {});
};

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');
const M = await import('../src/roadmap/challengeMerge.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const practice = { ...read('practice.json'), live: true };
const cur = learnerCurriculum(mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), practice).curriculum, practice);
assert.equal(cur.meta.hours, 2222, 'the rehearsals run against the live curriculum');
assert.ok(cur.projects.some((p) => p.id === 'M3'));
const KEY = 'roadmap-progress';
const copy = (x) => JSON.parse(JSON.stringify(x));

// ── Simulated browsers ──
const browsers = {};
const tick = () => { const t = Date.now(); while (Date.now() === t); };
// Make a browser the current one: its storage, its sync instance (a fresh module, so its own settings and status), and
// its saved progress loaded into the store the way a page load does it. The store is a singleton, so first blank it.
async function enter(name) {
  const b = (browsers[name] ||= { name, map: new Map(), Y: null });
  current = scratch;
  S.resetProgress(); S.__clearTombstoneForTest();
  current = b;
  b.Y ||= await import(`../src/roadmap/sync.js?browser=${name}`);
  handlers.storage.forEach((fn) => fn({ key: KEY }));
  return b;
}
const upd = (fn) => { tick(); S.update(fn); };
const resetWorld = () => { for (const k of Object.keys(browsers)) browsers[k].map.clear(); scratch.map.clear(); gh.content = null; gh.patches = []; };

// ── RL-2: migration rehearsal ──
S.initStore(cur);
const baseline = fixture('p1p5-baseline.json');
const P15 = ['P1', 'P2', 'P3', 'P4', 'P5'];
const exportNow = async () => { S.exportProgress(); return JSON.parse(await lastBlob.text()); };

test('RL-2 a v1.3 export through the real load path: P1-P5 and everything else unchanged, schema 3, no challenges', async () => {
  resetWorld();
  const raw = fixture('schema2-full.json');
  assert.equal(raw.schema, 2);
  const a = await enter('rehearsal');
  a.map.set(KEY, JSON.stringify(raw)); // the browser that last ran v1.3
  handlers.storage.forEach((fn) => fn({ key: KEY })); // load it, as the app does on open
  const was = baseline.progress['schema2-full'].sanitized;
  const now = S.getProgress();
  assert.equal(now.schema, 3);
  assert.deepEqual(now.challenges, {});
  assert.deepEqual(now.archived.challengeConflicts, []);
  assert.deepEqual(now.archived.challengeOverflow, []);
  assert.equal(now.archived.projects, undefined, 'nothing is set aside: M1 and M3 are in the live curriculum');
  assert.equal(now.curriculum, '1.4.0');
  // JSON diff: every P1-P5 entry equals the sanitized schema-2 value, byte for byte
  for (const id of P15) assert.equal(JSON.stringify(now.projects[id]), JSON.stringify(was.projects[id]), `${id} changed`);
  assert.deepEqual(Object.keys(now.projects), Object.keys(was.projects), 'no project appeared or went');
  for (const k of ['comps', 'projects', 'sessions', 'ladder', 'prefs', 'resources', 'topics', 'focus', 'pillarBaseline']) assert.equal(JSON.stringify(now[k]), JSON.stringify(was[k]), k);
  const { challengeConflicts, challengeOverflow, ...competencyArchive } = now.archived;
  assert.equal(JSON.stringify(competencyArchive), JSON.stringify(was.archived));
  // and the P1-P5 view models are what they were
  const idx = L.indexCurriculum(cur);
  for (const id of P15) assert.deepEqual({ state: L.projectState(idx, now, id), satisfied: L.satisfied(idx, now, id), isLocked: L.isLocked(idx, now, id), isHeld: L.isHeld(idx, now, id) }, baseline.progress['schema2-full'].states[id], id);
});

test('RL-2b export, import into a fresh store, export again: byte-identical apart from exported, meta.lastExported and updated', async () => {
  const first = await exportNow();
  assert.equal(first.schema, 3);
  // the P1-P5 entries are still the schema-2 ones in the file
  const was = baseline.progress['schema2-full'].sanitized;
  for (const id of P15) assert.equal(JSON.stringify(first.projects[id]), JSON.stringify(was.projects[id]), `${id} in the export`);
  // a fresh browser takes the file
  await enter('fresh');
  assert.deepEqual(S.getProgress().projects, {});
  const { next } = S.inspectBackup(copy(first), cur);
  S.applyBackup(next);
  const second = await exportNow();
  const strip = (x) => { const y = copy(x); delete y.exported; delete y.updated; y.meta = { ...y.meta }; delete y.meta.lastExported; return y; };
  assert.equal(JSON.stringify(strip(second)), JSON.stringify(strip(first)), 'only exported, updated and meta.lastExported differ');
  for (const k of ['exported', 'updated']) assert.equal(typeof second[k], 'string');
  assert.notEqual(second.updated, first.updated, 'updated is the one stamp an import sets (named, expected)');
});

// ── RL-3: sync rehearsal ──
const at = (m) => new Date(Date.UTC(2026, 11, 10, 10, m)).toISOString();
const sub = (o = {}) => ({ id: 'a1', startedAt: at(0), editedAt: at(30), submittedAt: at(30), answer: 'A', scores: {}, afterReveal: false, ...o });
const none = { challengeConflicts: [], challengeOverflow: [] };
const st = (attempts = [], archived = none, cid = 'CH1') => ({ challenges: attempts.length ? { [cid]: { attempts } } : {}, archived });
const M2 = (a, b) => M.mergeChallengeState(a, b);
// key order inside an attempt differs between a loaded and a merged copy; the content is what must match
const sorted = (v) => (Array.isArray(v) ? v.map(sorted) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted(v[k])])) : v);
const parts = (s) => JSON.stringify(sorted([s.challenges, s.archived.challengeConflicts, s.archived.challengeOverflow]));
const total = (s) => s.archived.challengeConflicts.length + s.archived.challengeOverflow.length;
const give = (cid, attempts, archived) => upd((d) => { d.challenges = { ...d.challenges, [cid]: { attempts } }; if (archived) d.archived = { ...d.archived, ...archived }; });
const start = async (name) => { const b = await enter(name); upd((d) => { d.meta.weeklyHours = 14; }); return b; };

test('RL-3 SY-4 two devices through connect: A records and syncs, B pulls, and B equals A in challenges and both archives', async () => {
  resetWorld();
  const a = await start('A');
  const m = M2(st([sub({ answer: 'A' })]), st([sub({ answer: 'B' })]));
  give('CH1', m.challenges.CH1.attempts, m.archived);
  await a.Y.connect('tok');
  const mine = copy(S.getProgress());
  assert.equal(JSON.parse(gh.content).archived.challengeConflicts.length, 1, 'on GitHub');
  const b = await enter('B');
  assert.deepEqual(S.getProgress().challenges, {}, 'B starts empty, with its own storage');
  await b.Y.connect('tok');
  assert.equal(parts(S.getProgress()), parts(mine));
  assert.equal(S.getProgress().archived.challengeConflicts.length, 1);
  assert.ok(b.map.get(KEY) && JSON.parse(b.map.get(KEY)).archived.challengeConflicts.length === 1, "saved in B's own storage");
  assert.ok(!a.map.has('roadmap-sync') || a.map.get('roadmap-sync') !== b.map.get('roadmap-sync'), 'separate settings per browser');
});

test('RL-3 MG-3 two submissions with different answers meet in syncNow: one is kept, the other archived as submission and restorable, and both browsers end equal', async () => {
  resetWorld();
  const a = await start('A');
  give('CH1', [sub({ answer: 'A' })]);
  await a.Y.connect('tok');
  const b = await start('B');
  give('CH1', [sub({ answer: 'B' })]); // the same attempt id, a different answer, made without a sync
  b.Y.setConflictResolver(async () => 'remote'); // take GitHub's copy; this browser's version must still be kept
  await b.Y.connect('tok');
  tick();
  await b.Y.syncNow({ quiet: false }); // and push the merge
  const merged = copy(S.getProgress());
  assert.equal(merged.challenges.CH1.attempts.length, 1);
  assert.equal(merged.archived.challengeConflicts.length, 1);
  const e = merged.archived.challengeConflicts[0];
  assert.equal(e.kind, 'submission');
  assert.deepEqual([merged.challenges.CH1.attempts[0].answer, e.attempt.answer].sort(), ['A', 'B']);
  assert.equal(JSON.parse(gh.content).archived.challengeConflicts.length, 1, 'GitHub holds the archive');
  const p = structuredClone({ challenges: merged.challenges, archived: merged.archived });
  const r = L.restoreConflict(p, e.key, at(59));
  assert.equal(r.attemptId, `r-${e.key.slice(0, 12)}`);
  assert.equal(p.challenges.CH1.attempts.find((x) => x.id === r.attemptId).answer, e.attempt.answer);
  await enter('A');
  await a.Y.syncNow({ quiet: false });
  assert.equal(parts(S.getProgress()), parts(merged), 'A converged on the same attempts and archive');
});

test('RL-3 MG-4 the same submission scored differently on two devices: the later scoredAt wins, the other scores are archived as review and restorable', async () => {
  resetWorld();
  const a = await start('A');
  give('CH1', [sub()]);
  await a.Y.connect('tok');
  const b = await enter('B'); // an empty browser takes GitHub's copy
  await b.Y.connect('tok'); // B pulls the submission
  assert.equal(S.getProgress().challenges.CH1.attempts.length, 1);
  const score = (x, note, when) => upd((d) => { Object.assign(d.challenges.CH1.attempts[0], { scores: { x }, review: [{ index: 0, note }], scoredAt: when }); });
  await enter('A');
  score(50, 'first', at(40));
  await a.Y.syncNow({ quiet: false }); // A pushes its scores
  await enter('B');
  score(70, 'second', at(45)); // B scored later, without having synced
  b.Y.setConflictResolver(async () => 'local');
  await b.Y.syncNow({ quiet: false }); // both changed: keep this browser's, which still folds GitHub's in
  const merged = copy(S.getProgress());
  assert.deepEqual(merged.challenges.CH1.attempts[0].scores, { x: 70 });
  // Pushing A's scores over GitHub's earlier, unscored copy archives nothing (an empty losing version is not real work),
  // so the one entry here is the real loser: A's scores.
  assert.equal(merged.archived.challengeConflicts.length, 1);
  const e = merged.archived.challengeConflicts[0];
  assert.ok(e, "A's scores are archived");
  assert.deepEqual(e.attempt, { id: 'a1', scores: { x: 50 }, review: [{ index: 0, note: 'first' }], scoredAt: at(40) });
  const p = structuredClone({ challenges: merged.challenges, archived: merged.archived });
  assert.deepEqual(L.restoreConflict(p, e.key, at(59)), { attemptId: 'a1' });
  assert.deepEqual(p.challenges.CH1.attempts[0].scores, { x: 50 });
  assert.ok(p.archived.challengeConflicts.some((x) => x.key === e.key), 'the restored entry is kept');
  await enter('A');
  await a.Y.syncNow({ quiet: false });
  assert.equal(parts(S.getProgress()), parts(merged));
});

test('RL-3 MG-17 submit and sync unscored on A, pull, score and sync on B, pull on A: no archive entry on either side and the scores win', async () => {
  resetWorld();
  const a = await start('A');
  give('CH1', [sub()]);
  await a.Y.connect('tok');
  const b = await enter('B');
  await b.Y.connect('tok'); // B pulls the unscored submission
  upd((d) => { Object.assign(d.challenges.CH1.attempts[0], { scores: { x: 70 }, review: [{ index: 0, note: 'good' }], scoredAt: at(45) }); });
  await b.Y.syncNow({ quiet: false });
  assert.equal(total(S.getProgress()), 0, 'B: nothing archived');
  assert.equal(total(JSON.parse(gh.content)), 0, 'GitHub: nothing archived');
  await enter('A');
  await a.Y.syncNow({ quiet: false });
  assert.equal(total(S.getProgress()), 0, 'A: nothing archived');
  assert.deepEqual(S.getProgress().challenges.CH1.attempts[0].scores, { x: 70 });
});

test('RL-3 MG-6 overflow survives further syncs with no duplicates, including a third browser', async () => {
  resetWorld();
  const mine = Array.from({ length: 7 }, (_, i) => sub({ id: `a${i}`, startedAt: at(2 * i), submittedAt: at(2 * i + 1) }));
  const theirs = Array.from({ length: 6 }, (_, i) => sub({ id: `b${i}`, startedAt: at(2 * i + 1), submittedAt: at(2 * i + 2) }));
  const a = await start('A');
  give('CH1', mine);
  await a.Y.connect('tok');
  const b = await start('B');
  give('CH1', theirs);
  b.Y.setConflictResolver(async () => 'remote');
  await b.Y.connect('tok');
  tick();
  await b.Y.syncNow({ quiet: false });
  assert.equal(S.getProgress().challenges.CH1.attempts.length, 10);
  assert.equal(S.getProgress().archived.challengeOverflow.length, 3);
  const settled = parts(S.getProgress());
  await enter('A');
  await a.Y.syncNow({ quiet: false });
  assert.equal(parts(S.getProgress()), settled, 'A has the same 10 attempts and 3 overflow entries');
  // a third device that holds the first device's attempts only, merges in
  const c = await start('C');
  give('CH1', mine);
  c.Y.setConflictResolver(async () => 'remote');
  await c.Y.connect('tok');
  tick();
  await c.Y.syncNow({ quiet: false });
  assert.equal(S.getProgress().archived.challengeOverflow.length, 3, 'no duplicate overflow entries');
  assert.equal(S.getProgress().challenges.CH1.attempts.length, 10);
  assert.equal(parts(S.getProgress()), settled);
  assert.equal(JSON.parse(gh.content).archived.challengeOverflow.length, 3, 'GitHub too');
});

test('RL-3 MG-7 archives survive export, import and sync: 2 conflicts and 3 overflow entries stay 5 on every browser and on GitHub', async () => {
  resetWorld();
  const many = Array.from({ length: 13 }, (_, i) => sub({ id: `m${i}`, startedAt: at(i), submittedAt: at(i + 1) }));
  const m = M2(M2(st(many), st([sub({ id: 'm0', startedAt: at(0), submittedAt: at(1), answer: 'other' })])), st([{ ...sub({ id: 'm5', startedAt: at(5) }), submittedAt: null, editedAt: at(50) }], none));
  const kept = M2(st(m.challenges.CH1.attempts), st([{ ...m.challenges.CH1.attempts[4], answer: 'rival' }, { ...m.challenges.CH1.attempts[5], answer: 'rival2' }]));
  const full = M2(kept, { challenges: {}, archived: { challengeConflicts: [], challengeOverflow: m.archived.challengeOverflow } });
  assert.equal(full.archived.challengeConflicts.length, 2);
  assert.equal(full.archived.challengeOverflow.length, 3);
  const a = await start('A');
  give('CH1', full.challenges.CH1.attempts, full.archived);
  assert.equal(total(S.getProgress()), 5);
  await a.Y.connect('tok');
  assert.equal(total(JSON.parse(gh.content)), 5, 'on GitHub');
  const exported = await exportNow(); // A's real export file
  assert.equal(total(exported), 5);
  const b = await enter('B'); // a new device: import the file, then sync
  S.applyBackup(S.inspectBackup(copy(exported), cur).next);
  assert.equal(total(S.getProgress()), 5, 'after import');
  b.Y.setConflictResolver(async () => 'local');
  await b.Y.connect('tok');
  assert.equal(total(S.getProgress()), 5, 'after sync');
  assert.equal(total(JSON.parse(gh.content)), 5);
  const c = await enter('C'); // another new device: sync only
  await c.Y.connect('tok');
  assert.equal(total(S.getProgress()), 5);
  assert.equal(parts(S.getProgress()), parts(JSON.parse(gh.content)));
});
