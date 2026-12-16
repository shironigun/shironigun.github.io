// The P1-P5 guard. Proves the practice tiers (mini-projects M1 and M3, challenges) change nothing for the five
// major projects, the competency links or recorded progress, by comparing the current code and content with
// scripts/fixtures/p1p5-baseline.json (generated from commit 66e3cce by scripts/make-p1p5-baseline.mjs).
// Anything that differs from the baseline and is not in the approved list below fails.
// Run: npm run test:guard
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const { sanitize, inspectBackup } = await import('../src/roadmap/store.js');

const content = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const baseline = fixture('p1p5-baseline.json');
const cur = mergeLadder(content('curriculum.json'), content('ladder.json'), content('overrides.json'), content('practice.json')).curriculum;
const idx = L.indexCurriculum(cur);
const PIDS = ['P1', 'P2', 'P3', 'P4', 'P5'];

// Approved differences (Plan A, Task 0). Everything else must equal the baseline.
const ALLOWED_APPENDS = { 'AI-20': ['M1'], 'EV-07': ['M1'], 'EV-14': ['M1'], 'EV-15': ['M3'], 'GV-14': ['M3'], 'AI-28': ['M3'] };
// Approved Batch 2 differences (decision-register.md, 15 Dec 2026). P4 follows EV-13 from phase 4 to phase 5; the competency arrays follow the spec's
// typed records (downgrades, the one added link AI-01>AI-10, the removed pair). Nothing else about P1-P5 or the competencies may differ.
const BATCH2_PROJECT = { P4: { phase: 5 } };
const records = new Map(content('prerequisites.json').records.filter((r) => r.population === 'spec').map((r) => [r.id, r]));
const batch2Arrays = (id, was) => {
  const hard = was.prereqs.filter((p) => { const r = records.get(`${p}>${id}`); return !r || r.target === 'hard'; });
  for (const r of records.values()) if (r.to === id && r.target === 'hard' && !hard.includes(r.from)) hard.push(r.from);
  const rec = [...was.recommended];
  for (const p of was.prereqs) if (records.get(`${p}>${id}`)?.target === 'recommended' && !rec.includes(p)) rec.push(p);
  return { prereqs: hard, recommended: rec };
};
const sorted = (a) => bytes([...a].sort());
const NEW_PROGRESS_KEYS = ['challenges', 'units'];
const NEW_ARCHIVE_KEYS = ['challengeConflicts', 'challengeOverflow'];
const bytes = (x) => JSON.stringify(x);
// Batch 5c: each major project's prerequisites in the order a learner meets them (hand-written; not derived from the code).
const PREREQ_ORDER = {
  P1: ['AI-03', 'AI-06', 'AI-02', 'AI-31'],
  P2: ['SF-03', 'EV-07', 'AI-22'],
  P3: ['SF-07', 'AI-24', 'AI-26'],
  P4: ['P2', 'EV-02', 'EV-08', 'EV-13'],
  P5: ['PM-07', 'PM-14', 'P2', 'PM-08', 'P3', 'GV-06', 'PM-16', 'PM-17', 'AI-27', 'GV-08', 'P4', 'EV-16', 'PM-04', 'PM-20', 'PM-19'],
};

test('G-0 the baseline is the one made from commit 66e3cce', () => {
  assert.equal(baseline.commit, '66e3cce');
  assert.deepEqual(Object.keys(baseline.projects), PIDS);
  assert.equal(Object.keys(baseline.competencies).length, 89);
});

test('G-1 each whole P1-P5 object equals its baseline, apart from the added kind (which must be major)', () => {
  for (const id of PIDS) {
    const now = cur.projects.find((p) => p.id === id);
    assert.ok(now, `${id} exists`);
    const { kind, ...rest } = now;
    assert.ok(kind === undefined || kind === 'major', `${id}.kind is ${kind}`);
    assert.equal(bytes(rest), bytes({ ...baseline.projects[id], ...(BATCH2_PROJECT[id] || {}) }), `${id} changed`);
    for (const [k, v] of Object.entries(BATCH2_PROJECT[id] || {})) assert.notEqual(bytes(baseline.projects[id][k]), bytes(v), `${id}.${k} is no longer a Batch 2 change`);
  }
});

test('G-2 prereqs, recommended, related and projects of all 89 competencies equal the baseline, apart from the approved appends', () => {
  const ids = Object.keys(baseline.competencies);
  assert.equal(cur.competencies.length, ids.length);
  for (const id of ids) {
    const now = cur.competencies.find((c) => c.id === id);
    assert.ok(now, `${id} exists`);
    const was = baseline.competencies[id];
    const want = batch2Arrays(id, was);
    for (const k of ['prereqs', 'recommended']) assert.equal(sorted(now[k]), sorted(want[k]), `${id}.${k} differs from the baseline plus the approved Batch 2 records`);
    assert.equal(bytes(now.related), bytes(was.related), `${id}.related changed`);
    assert.equal(bytes(now.projects.slice(0, was.projects.length)), bytes(was.projects), `${id}.projects: existing entries changed or moved`);
    const extra = now.projects.slice(was.projects.length);
    for (const e of extra) assert.ok((ALLOWED_APPENDS[id] || []).includes(e), `${id}.projects gained ${e}, which is not approved`);
    assert.equal(new Set(extra).size, extra.length, `${id}.projects has a duplicate`);
  }
});

// The current progress structures with the approved schema-3 and schema-4 additions taken out.
const withoutApproved = (p) => {
  const q = structuredClone(p);
  assert.ok(q.schema === 2 || q.schema === 3 || q.schema === 4, `schema is ${q.schema}`);
  q.schema = 2;
  for (const k of NEW_PROGRESS_KEYS) { if (k in q) assert.deepEqual(q[k], {}, `${k} must be empty for a fixture without challenges`); delete q[k]; }
  if ('challengeReset' in q) { assert.deepEqual(q.challengeReset, { resets: [], undone: [] }, 'challengeReset (Task 10) must be empty for a fixture without a reset'); delete q.challengeReset; }
  for (const k of NEW_ARCHIVE_KEYS) { if (k in q.archived) assert.deepEqual(q.archived[k], [], `archived.${k} must be empty`); delete q.archived[k]; }
  return q;
};

for (const name of ['p1p5-progress', 'schema2-full']) {
  test(`G-3 ${name}: sanitize, inspectBackup, a JSON round trip and sanitize again equal the baseline, apart from the schema-3 additions`, () => {
    const raw = fixture(`${name}.json`);
    const once = sanitize(raw, cur);
    const twice = sanitize(JSON.parse(JSON.stringify(inspectBackup(raw, cur).next)), cur);
    assert.equal(bytes(twice), bytes(once), 'a round trip changes the progress');
    const was = baseline.progress[name].sanitized;
    const now = withoutApproved(twice);
    // The stored version stamp follows the curriculum (1.4.0, Task 13): approved, so check it against the merged version, then set it aside.
    assert.equal(now.curriculum, cur.meta.version, 'the progress is stamped with the merged curriculum version');
    now.curriculum = was.curriculum;
    assert.deepEqual(Object.keys(now), Object.keys(was));
    for (const k of Object.keys(was)) assert.equal(bytes(now[k]), bytes(was[k]), `${name}: key ${k} differs from the baseline`);
    for (const id of Object.keys(was.projects)) assert.equal(bytes(twice.projects[id]), bytes(was.projects[id]), `${name}: projects.${id} is not byte-identical`);
    assert.equal(bytes(now), bytes(was));
  });

  test(`G-4 ${name}: the state of P1-P5 and their view models equal the baseline`, () => {
    const progress = sanitize(fixture(`${name}.json`), cur);
    const was = baseline.progress[name];
    for (const id of PIDS) {
      assert.deepEqual({
        state: L.projectState(idx, progress, id),
        satisfied: L.satisfied(idx, progress, id),
        isLocked: L.isLocked(idx, progress, id),
        isHeld: L.isHeld(idx, progress, id),
      }, was.states[id], `${name} ${id}`);
    }
    const views = L.projectViews(idx, progress).filter((v) => PIDS.includes(v.id));
    assert.equal(views.length, PIDS.length);
    for (const { project, kind, rank, ...v } of views) {
      assert.ok(kind === undefined || kind === 'major', `${v.id} view kind is ${kind}`);
      assert.equal(typeof rank, 'number', `${v.id} carries its rank in the practical order`);
      // Batch 5c approved difference: the prerequisite lists come in the order a learner meets them (PREREQ_ORDER below), the same members.
      const was5c = { ...was.views[v.id], ...(BATCH2_PROJECT[v.id] || {}) };
      const lists = { required: v.required.map((r) => r.id), missingCompetencies: v.missingCompetencies, missingProjects: v.missingProjects };
      assert.deepEqual(sorted(lists.required), sorted(was5c.required.map((r) => r.id)), `${name} ${v.id} required members`);
      assert.deepEqual(sorted(lists.missingCompetencies), sorted(was5c.missingCompetencies));
      assert.deepEqual(sorted(lists.missingProjects), sorted(was5c.missingProjects));
      assert.deepEqual(lists.required, PREREQ_ORDER[v.id], `${name} ${v.id} required order`);
      // 5c review fix: one ordered blocker list for every Needs line, equal to needsFirst, with the same members as the kind split.
      assert.deepEqual(v.missing, L.needsFirst(idx, progress, v.id), `${name} ${v.id} missing is the needsFirst list`);
      assert.deepEqual(sorted(v.missing), sorted([...v.missingProjects, ...v.missingCompetencies]), `${name} ${v.id} missing members`);
      const strip = ({ required, missingCompetencies, missingProjects, missing, ...rest }) => rest;
      assert.deepEqual(strip(v), strip(was5c), `${name} view ${v.id}`);
      const { kind: pk, ...proj } = project;
      assert.ok(pk === undefined || pk === 'major');
      assert.equal(bytes(proj), bytes({ ...baseline.projects[v.id], ...(BATCH2_PROJECT[v.id] || {}) }));
    }
  });
}

test('G-3 the fixtures are the shapes the plan describes', () => {
  const p = baseline.progress['p1p5-progress'].states;
  assert.deepEqual(Object.fromEntries(PIDS.map((id) => [id, p[id].state])), { P1: 'counts', P2: 'held', P3: 'active', P4: 'locked', P5: 'locked' });
  const raw = fixture('p1p5-progress.json');
  assert.equal(raw.projects.P1.status, 'validated');
  assert.ok(raw.projects.P1.link && raw.projects.P1.validatedBy);
  assert.equal(raw.projects.P2.status, 'delivered');
  assert.equal(Object.keys(raw.projects.P3.deliverables).length, 3);
  assert.equal(raw.projects.P4.status, 'not-started');
  assert.equal(raw.projects.P5, undefined);
  assert.equal(fixture('schema2-full.json').schema, 2);
});
