// Plan A, Task 14, RL-1: switching practice off must not silently destroy progress.
// With practice.json "live": true a learner records mini-project work (M1, M3 with its pasted report) and challenge
// attempts. If the switch ever goes back to false, the learner curriculum has no M1 or M3, and sanitize used to drop
// their entries on the next save. It now keeps them aside (archived.projects, archived.sessions) and puts them back
// when the project is in the curriculum again. Everything is in memory: stand-in storage, a mock gist.
// Run: npm test
import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => { storage.set(k, String(v)); },
  removeItem: (k) => storage.delete(k),
};
const handlers = {};
globalThis.window = { addEventListener: (t, fn) => { (handlers[t] ||= new Set()).add(fn); }, removeEventListener: (t, fn) => { handlers[t]?.delete(fn); } };
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };
mock.timers.enable({ apis: ['setTimeout'] });

const gh = { content: null };
globalThis.fetch = async (url, opts = {}) => {
  const path = String(url).replace('https://api.github.com', '');
  const method = opts.method || 'GET';
  const reply = (status, body) => ({ status, ok: status >= 200 && status < 300, json: async () => body, text: async () => JSON.stringify(body) });
  const file = () => ({ 'roadmap-progress.json': { content: gh.content } });
  if (path === '/user') return reply(200, { login: 'tester' });
  if (path.startsWith('/gists?')) return reply(200, gh.content === null ? [] : [{ id: 'g1', html_url: 'https://gist/g1', files: file() }]);
  if (path === '/gists/g1' && method === 'GET') return gh.content === null ? reply(404, {}) : reply(200, { id: 'g1', html_url: 'https://gist/g1', files: file() });
  if (path === '/gists/g1' && method === 'PATCH') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; return reply(200, { id: 'g1', html_url: 'https://gist/g1' }); }
  if (path === '/gists' && method === 'POST') { gh.content = JSON.parse(opts.body).files['roadmap-progress.json'].content; return reply(201, { id: 'g1', html_url: 'https://gist/g1' }); }
  return reply(404, {});
};

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const S = await import('../src/roadmap/store.js');
const Y = await import('../src/roadmap/sync.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const practice = read('practice.json');
const full = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), practice).curriculum;
const on = learnerCurriculum(full, { ...practice, live: true });
const off = learnerCurriculum(full, { ...practice, live: false });
const KEY = 'roadmap-progress';
const copy = (x) => JSON.parse(JSON.stringify(x));

// The browser runs with the switch OFF: the store is started against the live:false curriculum.
const at = (m) => new Date(Date.UTC(2026, 11, 10, 10, m)).toISOString();
const HASH = 'a'.repeat(64);
const evidenceRun = { runId: 'run-2026-0001', kitVersion: '1.2.3', variant: 'Externally sealed', reportHash: HASH };
const attempt = { id: 'a1', startedAt: at(0), editedAt: at(30), submittedAt: at(30), answer: 'My answer', scores: {}, afterReveal: false };

// What a learner who used practice while it was live holds: P1-P5 work from the real schema-2 fixture, plus M1 and M3.
const recorded = () => {
  const raw = fixture('schema2-full.json');
  raw.projects.M1 = { status: 'in-progress', deliverables: { k1: true, k2: true, k3: true }, link: 'https://example.com/m1', validatedBy: '' };
  raw.projects.M3 = { status: 'delivered', deliverables: { z1: true, z2: true }, link: 'https://example.com/m3', validatedBy: 'A. Reviewer', evidenceRun };
  raw.sessions = [...raw.sessions, { id: 'sess-m1', date: '2026-12-01', minutes: 60, note: 'M1 framing', ref: 'M1' }, { id: 'sess-m3', date: '2026-12-02', minutes: 90, note: 'Run day 1', ref: 'M3' }];
  raw.challenges = { CH1: { attempts: [attempt] } };
  return raw;
};
const withSwitchOn = S.sanitize(recorded(), on); // the learner's state exactly as the live app holds it
const hasAside = (s) => Boolean(s.archived.projects || s.archived.sessions);

test('RL-1a sanitize against live:false keeps M1, M3 (with evidenceRun) and their sessions aside, and challenge attempts as they are', () => {
  assert.ok(withSwitchOn.projects.M3.evidenceRun, 'precondition: live, the evidenceRun is held');
  const o = S.sanitize(copy(withSwitchOn), off);
  assert.equal(o.projects.M1, undefined);
  assert.equal(o.projects.M3, undefined);
  assert.deepEqual(o.archived.projects.M1, withSwitchOn.projects.M1);
  assert.deepEqual(o.archived.projects.M3, withSwitchOn.projects.M3);
  assert.deepEqual(o.archived.projects.M3.evidenceRun, evidenceRun);
  assert.deepEqual(o.archived.sessions.map((x) => x.id), ['sess-m1', 'sess-m3']);
  assert.ok(!o.sessions.some((x) => /^M\d/.test(x.ref)), 'not shown while the switch is off');
  assert.deepEqual(o.challenges.CH1.attempts.map((a) => a.id), ['a1'], 'attempts for a challenge this curriculum does not list are kept');
  // the P1-P5 work is untouched either way
  for (const id of ['P1', 'P2', 'P3', 'P4']) assert.deepEqual(o.projects[id], withSwitchOn.projects[id]);
  // and it is stable: a second pass changes nothing
  assert.deepEqual(S.sanitize(copy(o), off), o);
});

test('RL-1b on to off to on: save while off, load while on, and everything comes back deep-equal', () => {
  Y.disconnect();
  storage.clear();
  storage.set(KEY, JSON.stringify(withSwitchOn)); // what the browser holds from the live period
  S.initStore(off); // the app opens with the switch off
  const shown = S.getProgress();
  assert.equal(shown.projects.M3, undefined);
  assert.ok(shown.archived.projects.M3);
  S.update((d) => { d.meta.weeklyHours = 14; }); // an ordinary save while off: this is where entries used to be lost
  const stored = JSON.parse(storage.get(KEY));
  assert.deepEqual(stored.archived.projects.M3.evidenceRun, evidenceRun, 'written to storage, not only held in memory');
  const back = S.sanitize(stored, on);
  assert.equal(hasAside(back), false, 'nothing left aside once the projects are back');
  const expected = { ...withSwitchOn, meta: { ...withSwitchOn.meta, weeklyHours: 14 }, updated: stored.updated };
  // sessions are put back after the others, so compare them without regard to order
  const byId = (xs) => [...xs].sort((a, b) => (a.id < b.id ? -1 : 1));
  assert.deepEqual({ ...back, sessions: byId(back.sessions) }, { ...expected, sessions: byId(expected.sessions) });
  assert.deepEqual(back.projects.M1, withSwitchOn.projects.M1);
  assert.deepEqual(back.projects.M3, withSwitchOn.projects.M3);
  assert.deepEqual(back.challenges, withSwitchOn.challenges);
  // off again, saved again, on again: still the same (a second round trip loses nothing)
  const again = S.sanitize(JSON.parse(JSON.stringify(S.sanitize(copy(back), off))), on);
  assert.deepEqual(again, back);
});

test('RL-1c export and import while off: the file holds the aside entries, the import note says how many, and a later on-load restores them', () => {
  const exported = copy(S.getProgress()); // exportProgress writes exactly the state
  assert.ok(exported.archived.projects.M1 && exported.archived.projects.M3);
  const { next, summary } = S.inspectBackup(exported, off);
  assert.ok(summary.notes.some((n) => /2 projects that this version of the roadmap does not list were kept aside/.test(n)), summary.notes.join(' | '));
  assert.ok(summary.notes.some((n) => /1 session|2 sessions/.test(n) && /kept aside/.test(n)), summary.notes.join(' | '));
  assert.ok(!summary.notes.some((n) => /ignored/.test(n) && /project|session/.test(n)), 'nothing is reported as ignored');
  // an older backup from the live period, imported into a browser that is off
  const fromLive = S.inspectBackup(copy(withSwitchOn), off);
  assert.ok(fromLive.summary.notes.some((n) => /2 projects .* kept aside/.test(n)));
  assert.ok(fromLive.next.archived.projects.M3.evidenceRun);
  // apply it, save, and turn the switch on
  S.applyBackup(fromLive.next);
  const stored = JSON.parse(storage.get(KEY));
  const back = S.sanitize(stored, on);
  assert.deepEqual(back.projects.M1, withSwitchOn.projects.M1);
  assert.deepEqual(back.projects.M3, withSwitchOn.projects.M3);
  // importing into a browser that is on needs no note about aside entries
  assert.ok(!S.inspectBackup(copy(withSwitchOn), on).summary.notes.some((n) => /kept aside/.test(n) && /project/.test(n)));
  assert.deepEqual(next.archived.projects, exported.archived.projects);
});

test('RL-1d a sync round trip while the switch is off keeps the aside entries on GitHub and on a second browser', async () => {
  Y.disconnect();
  gh.content = null;
  storage.clear();
  storage.set(KEY, JSON.stringify(withSwitchOn));
  S.resetProgress(); S.__clearTombstoneForTest(); // a blank state first, then take the stored copy back in
  storage.set(KEY, JSON.stringify(withSwitchOn));
  handlers.storage.forEach((fn) => fn({ key: KEY }));
  assert.ok(S.getProgress().archived.projects.M3, 'this browser holds M3 aside');
  await Y.connect('tok'); // pushes
  const pushed = JSON.parse(gh.content);
  assert.deepEqual(pushed.archived.projects.M3.evidenceRun, evidenceRun, 'GitHub holds it');
  assert.deepEqual(pushed.archived.projects.M1, withSwitchOn.projects.M1);
  // a second browser (switch off) pulls it, saves, and a third load with the switch on shows everything
  Y.disconnect(); storage.clear();
  S.resetProgress(); S.__clearTombstoneForTest();
  await Y.connect('tok'); // pulls
  assert.ok(S.getProgress().archived.projects.M3, 'the second browser holds it aside');
  const saved = JSON.parse(storage.get(KEY));
  const back = S.sanitize(saved, on);
  assert.deepEqual(back.projects.M3, withSwitchOn.projects.M3);
  assert.deepEqual(back.projects.M1, withSwitchOn.projects.M1);
  // an edit here pushes again, still without losing them
  S.update((d) => { d.focus = ['SF-02']; });
  await Y.syncNow({ quiet: false });
  assert.deepEqual(JSON.parse(gh.content).archived.projects.M3.evidenceRun, evidenceRun);
});

test('RL-1e restore rules: a live entry wins over an aside one, a malformed aside entry is dropped, and reserved keys never become competencies', () => {
  const raw = copy(withSwitchOn);
  raw.archived = { ...raw.archived, projects: { M1: { status: 'validated', deliverables: {}, link: 'old', validatedBy: '' }, M9: 'junk', 'ZZ-1': { status: 'validated' } }, sessions: 'junk' };
  const o = S.sanitize(raw, on);
  assert.equal(o.projects.M1.link, 'https://example.com/m1', 'the entry in projects wins');
  assert.equal(o.archived.projects, undefined);
  assert.equal(o.archived.sessions, undefined);
  const o2 = S.sanitize({ ...raw, projects: {} }, on);
  assert.equal(o2.projects.M1.link, 'old', 'restored from aside when nothing live exists');
  const o3 = S.sanitize(raw, off);
  assert.deepEqual(Object.keys(o3.archived.projects).sort(), ['M1', 'M3']);
  assert.ok(!('projects' in o3.comps) && !('sessions' in o3.comps));
});

test('RL-1f a session without a usable id is counted once: missing and blank ids, aside sessions, and duplicates across sessions and archived.sessions', () => {
  const sess = (o) => ({ date: '2026-12-03', minutes: 30, note: '', ref: 'M1', ...o });
  const minutes = (xs) => xs.reduce((n, x) => n + x.minutes, 0);
  const cases = {
    'a current project, id missing': { raw: { sessions: [sess({ ref: 'P1' })] }, cur: on, live: 1, aside: 0 },
    'a current project, id blank': { raw: { sessions: [sess({ ref: 'P1', id: '' })] }, cur: on, live: 1, aside: 0 },
    'a current competency, id missing': { raw: { sessions: [sess({ ref: 'EV-07' })] }, cur: on, live: 1, aside: 0 },
    'an aside project, id missing': { raw: { sessions: [sess({ ref: 'M1' })] }, cur: off, live: 0, aside: 1 },
    'an aside project, id blank': { raw: { sessions: [sess({ ref: 'M1', id: '  '.trim() })] }, cur: off, live: 0, aside: 1 },
    'the same id in sessions and archived.sessions, project listed': { raw: { sessions: [sess({ id: 'd1' })], archived: { sessions: [sess({ id: 'd1' })] } }, cur: on, live: 1, aside: 0 },
    'the same id in sessions and archived.sessions, project not listed': { raw: { sessions: [sess({ id: 'd1' })], archived: { sessions: [sess({ id: 'd1' })] } }, cur: off, live: 0, aside: 1 },
    'a restored session with a missing id': { raw: { archived: { sessions: [sess({})] } }, cur: on, live: 1, aside: 0 },
  };
  for (const [name, { raw, cur, live, aside }] of Object.entries(cases)) {
    const once = S.sanitize(copy(raw), cur);
    assert.equal(once.sessions.length, live, `${name}: live count`);
    assert.equal((once.archived.sessions || []).length, aside, `${name}: aside count`);
    assert.equal(minutes([...once.sessions, ...(once.archived.sessions || [])]), 30, `${name}: minutes unchanged`);
    const ids = [...once.sessions, ...(once.archived.sessions || [])].map((x) => x.id);
    assert.ok(ids.every((id) => typeof id === 'string' && id.length > 0) && new Set(ids).size === ids.length, `${name}: ids present and unique`);
    const twice = S.sanitize(copy(once), cur);
    assert.deepEqual(twice.sessions, once.sessions, `${name}: stable (same ids and count)`);
    assert.deepEqual(twice.archived.sessions, once.archived.sessions, `${name}: aside stable`);
    // and across the switch: off then on restores the same single session
    if (aside) { const back = S.sanitize(copy(once), on); assert.equal(back.sessions.length, 1, `${name}: restored once`); assert.equal(back.sessions[0].id, ids[0]); }
  }
});
