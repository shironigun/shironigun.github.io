// Batch 8a, RG-1: an older app (store schema 3, no `units`) writes its whole state over a newer copy. The newer store must keep the
// unit ticks it holds on all three paths (a storage event, a fresh load, a sync pull), unless the older copy holds a reset it has not
// seen. Real store, stand-in localStorage and window, mock gist. Run: npm test. Nothing touches a browser or the network.
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const storage = new Map();
const KEY = 'roadmap-progress';
const SHADOW = 'roadmap-progress:units';
let failShadow = false;
let echo = null; // worst case: a tab hears its own save
let keyWrites = 0;
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => {
    if (k === SHADOW && failShadow) throw Object.assign(new Error('The quota has been exceeded.'), { name: 'QuotaExceededError' });
    storage.set(k, String(v));
    if (k === KEY) { keyWrites += 1; echo?.(); }
  },
  removeItem: (k) => storage.delete(k),
};
const listeners = [];
let mainHear = null; // the storage listener of the store instance sync.js uses (set up in RG1-C)
globalThis.window = { addEventListener: (t, fn) => { if (t === 'storage') listeners.push(fn); }, removeEventListener() {} };
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };
mock.timers.enable({ apis: ['setTimeout'] });

const gh = { content: null, patches: [], posts: 0, reads: 0, onRead: null };
globalThis.fetch = async (url, opts = {}) => {
  const p = String(url).replace('https://api.github.com', '');
  const method = opts.method || 'GET';
  if (method === 'POST') gh.posts += 1;
  const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => JSON.stringify(body) });
  const file = () => ({ 'roadmap-progress.json': { content: gh.content } });
  if (p === '/user') return reply(200, { login: 'tester' });
  if (p.startsWith('/gists?')) return reply(200, gh.content === null ? [] : [{ id: 'g1', html_url: 'https://gist/g1', files: file() }]);
  if (p === '/gists/g1' && method === 'GET') { gh.reads += 1; const f = gh.onRead; gh.onRead = null; f?.(); }
  if (p === '/gists/g1' && method === 'GET') return reply(200, { id: 'g1', html_url: 'https://gist/g1', files: file() });
  if (p === '/gists/g1' && method === 'PATCH') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; gh.patches.push(JSON.parse(gh.content)); return reply(200, { id: 'g1', html_url: 'https://gist/g1' }); }
  return reply(404, {});
};

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const M = await import('../src/roadmap/model.js');
const L = await import('../src/roadmap/logic.js');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const practice = rd('src/content/roadmap/practice.json');
const cur = learnerCurriculum(mergeLadder(rd('src/content/roadmap/curriculum.json'), rd('src/content/roadmap/ladder.json'), rd('src/content/roadmap/overrides.json'), practice).curriculum, practice);
const idx = L.indexCurriculum(cur);
const U1 = 'seeing-theory#sampling-and-clt';
const U2 = 'seeing-theory#confidence-intervals';
const R1 = '2030-01-01T00:00:00.000Z';
const R2 = '2030-02-01T00:00:00.000Z';
const json = JSON.stringify;
const put = (raw) => storage.set(KEY, json(raw));

// A new store instance each time (the module keeps its state), sharing the one stand-in storage.
let n = 0;
async function open({ init = true } = {}) {
  const at = listeners.length;
  const X = await import(`../src/roadmap/store.js?rg1-${++n}`);
  const tab = { X, saves: 0, init: () => { X.initStore(cur); tab.hear = listeners[at]; }, fire: () => tab.hear({ key: KEY }) };
  X.onSaved(() => { tab.saves += 1; });
  if (init) tab.init();
  return tab;
}
const tickIn = (X, ...units) => X.update((d) => units.forEach((u) => L.tickUnit(idx, d, u, true)));
// The copy the live schema-3 app writes: its own whole state, no `units` key.
const older = (X, { schema = 3, reset } = {}) => {
  const c = structuredClone(X.getProgress());
  delete c.units;
  if (schema === undefined) delete c.schema; else c.schema = schema;
  if (reset) c.challengeReset = reset;
  return c;
};
const reset = (resets, undone = []) => ({ resets, undone });
const fresh = () => { storage.clear(); failShadow = false; echo = null; keyWrites = 0; };
const units = (X) => Object.keys(X.getProgress().units).sort();

// ------------------------------------------------------------ the three paths
test('RG1-A a storage event from an older tab keeps the unit ticks held here, saves them and tells the user once', async () => {
  fresh();
  const t = await open();
  tickIn(t.X, U1, U2);
  const seqBefore = t.X.getChangeSeq(); const savedBefore = t.saves;
  put(older(t.X)); t.X.dismissToast();
  t.fire();
  assert.deepEqual(units(t.X), [U1, U2].sort());
  const stored = JSON.parse(storage.get(KEY));
  assert.equal(stored.schema, 4); assert.deepEqual(Object.keys(stored.units).sort(), [U1, U2].sort());
  assert.deepEqual(Object.keys(JSON.parse(storage.get(SHADOW)).units).sort(), [U1, U2].sort());
  assert.equal(t.X.getChangeSeq(), seqBefore + 1, 'a real change: sync will push it');
  assert.equal(t.saves, savedBefore + 1, 'saved() listeners told once');
  assert.match(t.X.getToast().text, /^An older version of the roadmap saved your progress in another tab or device\. Your learning-unit ticks were kept here\. Reload any other open roadmap tabs\.$/);
});

test('RG1-B a fresh load after an older tab saved reads the shadow, repairs, saves and tells the user once', async () => {
  fresh();
  const a = await open();
  tickIn(a.X, U1, U2);
  put(older(a.X));
  assert.equal(JSON.parse(storage.get(KEY)).units, undefined, 'the older app wrote no units');
  const b = await open({ init: false });
  b.init();
  assert.deepEqual(units(b.X), [U1, U2].sort());
  assert.equal(b.saves, 1); assert.ok(b.X.getChangeSeq() >= 1);
  assert.deepEqual(Object.keys(JSON.parse(storage.get(KEY)).units).sort(), [U1, U2].sort());
  assert.match(b.X.getToast().text, /^An older version of the roadmap/);
});

test('RG1-C a sync pull of an older copy keeps the ticks held here and marks the change so the next sync pushes it', async () => {
  fresh();
  const t = await open();
  tickIn(t.X, U1, U2);
  const raw = older(t.X);
  const { next, fromOlder } = t.X.inspectSynced(raw);
  assert.equal(fromOlder, true);
  const seq = t.X.getChangeSeq(); const saves = t.saves;
  assert.equal(t.X.replaceFromSync(next, { fromOlder }), true, 'differs from GitHub: not covered');
  assert.deepEqual(units(t.X), [U1, U2].sort());
  assert.equal(t.X.getChangeSeq(), seq + 1); assert.equal(t.saves, saves + 1);
  assert.notEqual(t.X.getProgress().updated, raw.updated, 'a new stamp, so syncDecision pushes');
  assert.match(t.X.getToast().text, /^An older version of the roadmap/);
});

test('RG1-C through the real sync.js: pull an older gist copy, then the next sync PATCHes the ticks back', async () => {
  fresh(); gh.patches.length = 0;
  const S = await import('../src/roadmap/store.js');
  const at = listeners.length; S.initStore(cur); mainHear = listeners[at];
  const Y = await import('../src/roadmap/sync.js');
  tickIn(S, U1);
  const copy = older(S); copy.updated = '2026-01-01T00:00:00.000Z';
  gh.content = json(copy);
  Y.setConflictResolver(async () => 'remote');
  await Y.connect('tok');
  assert.deepEqual(Object.keys(S.getProgress().units), [U1]);
  assert.match(S.getToast().text, /^An older version of the roadmap/, 'the recovery toast is the one left on screen');
  assert.equal(S.getDurability().remote, 'pending', 'GitHub does not hold it yet');
  await Y.syncNow();
  assert.equal(gh.patches.length, 1);
  assert.deepEqual(Object.keys(gh.patches[0].units), [U1]); assert.equal(gh.patches[0].schema, 4);
  Y.disconnect();
});

// ------------------------------------------------------------ which copies count as older
test('RG1-SCHEMA a missing schema and schema 3 both recover; schema 4 with empty units clears; a future schema is rejected', async () => {
  for (const schema of [undefined, 3, 0]) {
    fresh();
    const t = await open(); tickIn(t.X, U1);
    put(older(t.X, { schema })); t.fire();
    assert.deepEqual(units(t.X), [U1], `schema ${schema}`);
  }
  fresh();
  const t = await open(); tickIn(t.X, U1);
  const four = { ...older(t.X, { schema: 4 }), units: {} };
  put(four); t.X.dismissToast(); t.fire();
  assert.deepEqual(units(t.X), [], 'schema 4 with units {} is a real "no ticks"');
  assert.equal(t.X.getToast(), null);
  const s4 = t.X.inspectSynced(four); assert.equal(s4.fromOlder, false);
  // B as well: a schema-4 main key never reads the shadow
  const b = await open({ init: false }); tickIn(t.X, U1); put(four); b.init(); assert.deepEqual(units(b.X), []);
  // a future schema is not "older": rejected where it is checked (sync) and never taken from another tab (below)
  const future = { ...older(t.X, { schema: 99 }), units: {} };
  assert.throws(() => t.X.inspectSynced(future), /newer version/);
});

test('RG1-NEWER a newer app\'s copy from another tab is not taken, not recovered and never written over: this tab keeps its state and says so once', async () => {
  fresh();
  const t = await open(); tickIn(t.X, U1);
  const before = structuredClone(t.X.getProgress());
  const future = { ...older(t.X, { schema: 99 }), units: {}, extraFromTheFuture: { kept: true } };
  put(future); const stored = storage.get(KEY); t.X.dismissToast(); const saves = t.saves;
  t.fire();
  assert.deepEqual(t.X.getProgress(), before, 'the in-memory state is unchanged: no sanitised future copy, no recovery');
  assert.equal(storage.get(KEY), stored, 'nothing was written over the newer copy');
  assert.match(t.X.getToast()?.text || '', /A newer version of the roadmap saved your progress in another tab\. Reload this page/);
  assert.equal(t.saves, saves, 'no saved() notification: nothing was saved');
  t.X.dismissToast(); t.fire(); assert.equal(t.X.getToast(), null, 'said once');
  // a later change in this older tab is not written over the newer copy either, and the tab says it is not saved
  tickIn(t.X, U2);
  assert.equal(storage.get(KEY), stored, 'a later change does not overwrite the newer copy');
  assert.equal(t.X.getDurability().local, 'failed'); assert.equal(t.X.getDurability().unsaved, true);
});

// ------------------------------------------------------------ the shadow
test('RG1-SHADOW a corrupt shadow is ignored; malformed unit ids in it are dropped', async () => {
  fresh();
  const a = await open(); tickIn(a.X, U1);
  const main = older(a.X); put(main);
  for (const bad of ['not json {', json([1, 2]), json('x'), json(null), json({ units: 'x' }), json({ units: [U1] })]) {
    storage.set(SHADOW, bad);
    const b = await open();
    assert.deepEqual(units(b.X), [], `ignored: ${bad}`); assert.equal(b.X.getToast(), null);
    put(main); // the failed attempt must not have repaired anything
  }
  storage.set(SHADOW, json({ units: { [U1]: true, [U2]: 'yes', 'bad id': true, '': true, '<img src=x>': true, '../x': true, __proto__: true, ['a'.repeat(300) + '#x y']: true }, reset: { resets: ['nope'] } }));
  const c = await open();
  assert.deepEqual(units(c.X), [U1]);
  for (const id of units(c.X)) assert.match(id, M.UNIT_ID);
});

test('RG1-DURABLE if the main key saves but the shadow write throws, the save is reported as not durable', async () => {
  fresh();
  const t = await open();
  failShadow = true;
  tickIn(t.X, U1);
  assert.ok(storage.has(KEY), 'the main key did save');
  assert.equal(t.X.getDurability().local, 'failed'); assert.equal(t.X.getDurability().unsaved, true);
  failShadow = false;
  assert.equal(t.X.retrySave(), true);
  assert.equal(t.X.getDurability().local, 'saved'); assert.equal(t.X.getDurability().unsaved, false);
  assert.deepEqual(Object.keys(JSON.parse(storage.get(SHADOW)).units), [U1]);
});

test('RG1-SHADOW-EVERY-SAVE the shadow is rewritten on every save, with the reset snapshot', async () => {
  fresh();
  const t = await open();
  tickIn(t.X, U1);
  assert.deepEqual(Object.keys(JSON.parse(storage.get(SHADOW)).units), [U1]);
  t.X.resetProgress();
  const sh = JSON.parse(storage.get(SHADOW));
  assert.deepEqual(sh.units, {}); assert.equal(sh.reset.resets.length, 1); assert.ok(sh.savedAt);
});

// ------------------------------------------------------------ the reset guard (B8-1)
// Each case runs on A, B and C. `held` is what this browser knows; `theirs` is the older copy's reset record.
async function guard({ known, theirs }) {
  const out = {};
  for (const via of ['A', 'B', 'C']) {
    fresh();
    const t = await open();
    if (known) t.X.update((d) => { d.challengeReset = reset(known); }); // a reset this browser already holds
    tickIn(t.X, U1);
    const copy = older(t.X, { reset: theirs });
    if (via === 'A') { put(copy); t.fire(); out.A = units(t.X); }
    if (via === 'B') { put(copy); const b = await open(); out.B = units(b.X); }
    if (via === 'C') { const { next, fromOlder } = t.X.inspectSynced(copy); t.X.replaceFromSync(next, { fromOlder }); out.C = units(t.X); }
  }
  return out;
}
test('RG1-GUARD an older copy with no new active reset keeps the units', async () => {
  assert.deepEqual(await guard({ known: null, theirs: reset([]) }), { A: [U1], B: [U1], C: [U1] });
});
test('RG1-GUARD a new active reset in the older copy clears the units', async () => {
  assert.deepEqual(await guard({ known: null, theirs: reset([R1]) }), { A: [], B: [], C: [] });
});
test('RG1-GUARD an undone reset does not clear the units', async () => {
  assert.deepEqual(await guard({ known: null, theirs: reset([R1], [R1]) }), { A: [U1], B: [U1], C: [U1] });
});
test('RG1-GUARD a reset already known here (the shadow holds it) does not clear units ticked after it', async () => {
  assert.deepEqual(await guard({ known: [R1], theirs: reset([R1]) }), { A: [U1], B: [U1], C: [U1] });
  // and a second, unseen reset on top of the known one does clear
  assert.deepEqual(await guard({ known: [R1], theirs: reset([R1, R2]) }), { A: [], B: [], C: [] });
});

// ------------------------------------------------------------ recovery is a real change, with no loop and one toast
test('RG1-LOOP a tab that hears its own repair does not repair again, save again or toast again', async () => {
  fresh();
  const t = await open(); tickIn(t.X, U1);
  put(older(t.X)); t.X.dismissToast();
  keyWrites = 0; echo = () => t.fire(); // every write of the main key is heard by the same tab
  const first = (t.fire(), t.X.getToast());
  assert.ok(first, 'one toast'); assert.equal(keyWrites, 1, 'one write of the main key, heard once, no second write');
  assert.equal(t.saves, 2, 'saved() told once for the repair, plus once for the tick');
  t.X.dismissToast(); t.fire();
  assert.equal(t.X.getToast(), null, 'hearing the repaired copy again says nothing');
  assert.equal(keyWrites, 1);
  // another new tab hearing the repaired copy: not older, so nothing to repair
  const o = await open(); echo = null; put(JSON.parse(storage.get(KEY))); o.X.dismissToast(); o.fire();
  assert.equal(o.X.getToast(), null); assert.deepEqual(units(o.X), [U1]);
});

test('RG1-LOOP two recoveries are two events, and each toasts once', async () => {
  fresh();
  const t = await open(); tickIn(t.X, U1);
  const seen = [];
  for (let i = 0; i < 2; i += 1) { t.X.dismissToast(); put(older(t.X)); t.fire(); seen.push(t.X.getToast()); }
  assert.notEqual(seen[0], seen[1]); assert.ok(seen.every(Boolean));
});

test('RG1-NOTHING-HELD an older copy when this browser holds no ticks says nothing and saves nothing extra', async () => {
  fresh();
  const t = await open();
  put(older(t.X)); keyWrites = 0; t.fire();
  assert.equal(t.X.getToast(), null); assert.equal(keyWrites, 0);
});

// ------------------------------------------------------------ explicit restore (B8-6)
test('RG1-RESTORE a backup with no units field shows the line with the count at confirmation; the backup wins; Undo brings the ticks back', async () => {
  fresh();
  const t = await open(); tickIn(t.X, U1, U2);
  const raw = older(t.X);
  const preview = await t.X.readBackup({ text: async () => json(raw) }); // the real preview path
  assert.equal(preview.summary.noUnits, true);
  assert.equal(t.X.backupUnitsWarning(preview.summary), 'This backup has no learning-unit ticks; restoring clears the 2 here. Undo brings them back.');
  const third = 'seeing-theory#probability-and-large-numbers';
  tickIn(t.X, third); // another tab ticks while the dialog is open
  assert.match(t.X.backupUnitsWarning(preview.summary), /clears the 3 here/, 'counted when he confirms, not at preview');
  t.X.applyBackup(preview.next);
  assert.deepEqual(units(t.X), [], 'the backup wins');
  t.X.undo();
  assert.deepEqual(units(t.X), [U1, U2, third].sort(), 'Undo brings every tick back');
  assert.equal(t.X.getToast().text, 'Undone.');
});

test('RG1-RESTORE no line for a schema-4 backup with empty units, nor when this browser has no ticks', async () => {
  fresh();
  const t = await open(); tickIn(t.X, U1);
  const four = { ...older(t.X, { schema: 4 }), units: {} };
  const p4 = await t.X.readBackup({ text: async () => json(four) });
  assert.equal(p4.summary.noUnits, false); assert.equal(t.X.backupUnitsWarning(p4.summary), null);
  const p3 = await t.X.readBackup({ text: async () => json(older(t.X)) });
  t.X.update((d) => { d.units = {}; });
  assert.equal(t.X.backupUnitsWarning(p3.summary), null, 'nothing here to clear');
});

// Last in the file: it leaves the shared store instance (the one sync.js uses) marked stale.
test('RG1-NEWER-SYNC a tab that saw a newer app\'s copy sends nothing to GitHub: not when it turns stale mid-sync, not after a later change; it stays unsaved', async () => {
  fresh();
  const S = await import('../src/roadmap/store.js');
  const Y = await import('../src/roadmap/sync.js');
  assert.ok(mainHear, 'runs after RG1-C, which set up the store sync.js uses');
  const flush = async () => { for (let i = 0; i < 20; i += 1) await new Promise((r) => setImmediate(r)); };
  const toggle = () => { const on = !S.getProgress().units[U2]; S.update((d) => L.tickUnit(idx, d, U2, on)); };
  Y.startSync(); // as the app does: every save schedules a sync
  gh.content = json(S.getProgress());
  Y.setConflictResolver(async () => 'local');
  await Y.connect('tok');
  const patches = gh.patches.length; const posts = gh.posts;
  // 1. A change here schedules a push; while that sync reads GitHub, the newer app saves here (it has not synced yet).
  let stored = null;
  gh.onRead = () => { put({ ...structuredClone(S.getProgress()), schema: 99, updated: '2031-01-01T00:00:00.000Z' }); stored = storage.get(KEY); mainHear({ key: KEY }); };
  toggle();
  assert.equal(S.isStaleTab(), false);
  mock.timers.tick(3000); await flush();
  assert.equal(S.isStaleTab(), true, 'the newer copy arrived during the sync');
  assert.equal(gh.patches.length, patches, 'the sync that was already reading does not PATCH');
  // 2. A later change in the stale tab: save() refuses, saved() schedules a sync, which sends no request at all.
  const reads = gh.reads; const seq = S.getChangeSeq();
  toggle();
  assert.ok(S.getChangeSeq() > seq, 'the change happened in memory');
  mock.timers.tick(3000); await flush();
  await Y.syncNow({ quiet: false }); // and an explicit one, as on tab hide or coming back online
  assert.equal(gh.reads, reads, 'no request to GitHub from a stale tab');
  assert.equal(gh.patches.length, patches, 'no PATCH of the stale snapshot');
  assert.equal(gh.posts, posts, 'no new gist');
  assert.equal(storage.get(KEY), stored, 'the newer local copy is untouched');
  assert.equal(S.getDurability().unsaved, true, 'the stale tab stays visibly unsaved');
  assert.notEqual(S.getDurability().remote, 'synced');
  assert.match(S.getToast()?.text || '', /A newer version of the roadmap is open in another tab\. Reload this page to sync\./);
  Y.disconnect();
});
