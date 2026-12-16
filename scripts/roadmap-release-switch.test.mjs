// The practice release switch (practice.json "live"; true since Task 14, 11 Dec 2026). While it is false every learner-facing screen must see
// P1-P5 only: no mini-projects, no challenges, no M1/M3 ids, no dependency on them, and the headline without
// the practice hours. The build check and these tests still validate the full practice content.
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum, practiceFileErrors } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const { sanitize } = await import('../src/roadmap/store.js');

const content = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const realPractice = content('practice.json');
const build = (practice) => {
  const full = mergeLadder(content('curriculum.json'), content('ladder.json'), content('overrides.json'), practice).curriculum;
  return { full, learner: learnerCurriculum(full, practice) }; // exactly how src/roadmap/data.js builds it
};
const off = build({ ...realPractice, live: false });
const on = build({ ...realPractice, live: true });
const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);

test('RS-0 the real file ships with live true, every activation gate holds, and live is required and must be a boolean', () => {
  assert.equal(realPractice.live, true, 'activated in Task 14 (11 Dec 2026)');
  // The activation gates (Plan A, Tasks 10 and 14): each guarding file exists AND is part of the "test" script, or it guards nothing.
  const script = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.test.split(/\s+/);
  for (const f of ['roadmap-reset-tombstone', 'roadmap-switch-off', 'roadmap-release-rehearsal', 'roadmap-challenge-content', 'roadmap-challenge-visibility']) {
    assert.ok(fs.existsSync(new URL(`./${f}.test.mjs`, import.meta.url)), `scripts/${f}.test.mjs is missing`);
    assert.ok(script.includes(`scripts/${f}.test.mjs`), `package.json "test" does not run scripts/${f}.test.mjs`);
  }
  // RL-1 (switching practice off keeps progress) must exist by id, and the PV content tests must be there.
  const switchOff = fs.readFileSync(new URL('./roadmap-switch-off.test.mjs', import.meta.url), 'utf8');
  assert.match(switchOff, /test\('RL-1a /);
  assert.match(switchOff, /test\('RL-1b /);
  assert.match(fs.readFileSync(new URL('./roadmap-challenge-content.test.mjs', import.meta.url), 'utf8'), /test\('PV-/);
  assert.deepEqual(practiceFileErrors(realPractice), []);
  const { live, ...noLive } = realPractice;
  assert.ok(practiceFileErrors(noLive).some((e) => /live is required/.test(e)));
  assert.ok(practiceFileErrors({ ...realPractice, live: 'false' }).some((e) => /live is required/.test(e)));
});

test('RS-1 live false: P1-P5 only, no challenges, 2,195 h, phases add up to the headline', () => {
  const c = off.learner;
  assert.deepEqual(c.projects.map((p) => p.id), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.ok(c.projects.every((p) => p.kind === 'major'));
  assert.deepEqual(c.challenges, []);
  assert.equal(c.meta.hours, 2195);
  assert.equal(sum(c.phases, (p) => p.hours), c.meta.hours);
  assert.equal(c.phases.find((p) => p.id === 2).hours, 505);
  assert.equal(c.phases.find((p) => p.id === 5).hours, 269); // includes P4 since Batch 2 (it was 203)
  for (const ph of c.phases) assert.equal(ph.hours, sum(c.competencies.filter((x) => x.phase === ph.id), (x) => x.hours) + sum(c.projects.filter((x) => x.phase === ph.id), (x) => x.hours || 0));
  assert.equal(off.full.meta.hours, 2222, 'the full merge keeps the 27 practice hours for validation');
});

test('RS-2 live false: no M1, M3 or CH1-CH6 anywhere a learner screen can reach, and no dependency on them', () => {
  const c = off.learner;
  assert.doesNotMatch(JSON.stringify(c), /"(M1|M3|CH[1-6])"/);
  const idx = L.indexCurriculum(c);
  assert.doesNotMatch(JSON.stringify([...idx.byId.keys(), ...idx.projById.keys()]), /"(M1|M3|CH[1-6])"/);
  assert.equal(idx.projects.length, 5);
  const progress = sanitize(null, c);
  const views = L.projectViews(idx, progress);
  assert.deepEqual(views.map((v) => v.id ?? v.p?.id ?? v.project?.id), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.doesNotMatch(JSON.stringify(views), /"(M1|M3)"/);
  assert.doesNotMatch(JSON.stringify(L.nextProject(idx, progress) ?? null), /"(M1|M3)"/);
  const deps = L.projectDependencies(idx);
  assert.ok(deps.length > 0);
  assert.ok(deps.every((d) => /^P\d+$/.test(d.from) && /^P\d+$/.test(d.to)));
  assert.ok(!deps.some((d) => d.from === 'P2' && d.to === 'M3'));
  // the full merge does contain them, so the checks above are not vacuous
  assert.match(JSON.stringify(off.full), /"M3"/);
  assert.ok(L.projectDependencies(L.indexCurriculum(off.full)).some((d) => d.from === 'P2' && d.to === 'M3'));
});

test('RS-3 live true: the learner-facing curriculum equals the full merge (2,222 h, M1 and M3 present)', () => {
  assert.equal(on.learner, on.full);
  assert.deepEqual(on.learner, on.full);
  assert.equal(on.learner.meta.hours, 2222);
  assert.ok(on.learner.projects.some((p) => p.id === 'M1') && on.learner.projects.some((p) => p.id === 'M3'));
  assert.equal(on.learner.challenges.length, 6);
  assert.equal(sum(on.learner.phases, (p) => p.hours), 2222);
});

test('RS-4 saved progress keeps every field and value whether practice is off or on', () => {
  for (const name of ['p1p5-progress', 'schema2-full']) {
    const raw = fixture(`${name}.json`);
    const a = sanitize(raw, off.learner);
    const b = sanitize(raw, on.learner);
    const keep = (x) => { const { challenges, archived, schema, ...rest } = x; return rest; };
    assert.deepEqual(keep(a), keep(b), `${name}: off and on differ`);
    assert.deepEqual(a, b, `${name}: off and on differ in full`);
    // every project, competency and other recorded entry in the input survives, with the same value
    const input = sanitize(raw, on.full);
    for (const k of Object.keys(input)) assert.deepEqual(a[k], input[k], `${name}: ${k} lost while off`);
    for (const id of Object.keys(input.projects)) assert.deepEqual(a.projects[id], input.projects[id], `${name}: ${id}`);
  }
});

test('RS-5 only live false hides practice: turning it on is the one switch', () => {
  assert.equal(learnerCurriculum(on.full, { live: true }), on.full);
  assert.notEqual(learnerCurriculum(on.full, { live: false }), on.full);
  assert.notEqual(learnerCurriculum(on.full, {}), on.full, 'a missing live behaves as off');
});

test('RS-6 activation gate: practice cannot go live until the reset-tombstone tests exist', () => {
  const live = content('practice.json').live === true;
  const gate = fs.existsSync(new URL('./roadmap-reset-tombstone.test.mjs', import.meta.url));
  // The file must also run: it has to be named in the "test" script of package.json, or it guards nothing.
  const script = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.test;
  const runs = script.split(/\s+/).includes('scripts/roadmap-reset-tombstone.test.mjs');
  assert.ok(!live || (gate && runs), 'practice.json has "live": true but the reset-tombstone tests are missing or not in the "test" script (Plan A, Task 10 gate)');
});

test('RS-6b the reset-tombstone tests exist and are part of npm test (checked now, whether or not practice is live)', () => {
  assert.ok(fs.existsSync(new URL('./roadmap-reset-tombstone.test.mjs', import.meta.url)), 'scripts/roadmap-reset-tombstone.test.mjs is missing');
  const script = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.test;
  assert.ok(script.split(/\s+/).includes('scripts/roadmap-reset-tombstone.test.mjs'), 'package.json "test" does not run scripts/roadmap-reset-tombstone.test.mjs');
});

test('PC-2 the merged curriculum is version 1.4.0, with the practice switch on or off', () => {
  assert.equal(content('overrides.json').meta.set.version, '1.4.0');
  assert.equal(on.full.meta.version, '1.4.0');
  assert.equal(off.full.meta.version, '1.4.0');
  assert.equal(off.learner.meta.version, '1.4.0');
  assert.notEqual(content('curriculum.json').meta.version, '1.4.0', 'the version comes from the override, curriculum.json is untouched');
});
