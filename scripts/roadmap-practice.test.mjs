// Tests for the practice tiers on the roadmap (Plan A, Tasks 1-4): the hour accounting, the practice merge,
// the content contract and the real content of practice.json. The hour tests are relational: they compute
// every term from the files or from a fixture, and assert how the terms relate. No total is hard-coded.
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import * as Ladder from '../src/roadmap/ladder.js';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder } = Ladder;
const L = await import('../src/roadmap/logic.js');

const root = new URL('../', import.meta.url);
const read = (f) => JSON.parse(fs.readFileSync(new URL(`src/content/roadmap/${f}`, root), 'utf8'));
const raw = read('curriculum.json');
const lad = read('ladder.json');
const realOverrides = read('overrides.json');
const realPractice = read('practice.json');

// ─── Fixtures ──────────────────────────────────────────────────────────────────────────────────────────
const sum = (xs, f = (x) => x) => xs.reduce((a, x) => a + f(x), 0);
const merge = (ov = {}, practice = {}) => mergeLadder(raw, lad, ov, practice).curriculum;
const mini = (id, phase, hours, competencies = ['AI-20']) => ({
  id, name: `Fixture ${id}`, summary: 'A fixture mini-project.', phase, hours, prereqs: ['EV-07'], recommended: [], competencies,
  deliverables: ['A deliverable'], criteria: ['A criterion'], independence: 'Fixture.',
});
const challenge = (id, minutes) => ({ id, type: 'diagnostic', title: `Fixture ${id}`, phase: 2, bestAfter: ['EV-14'], minutes, domain: 'insurance claims', format: 'text', objective: 'o', brief: 'b', rubric: [{ key: 'a', label: 'A', weight: 100 }], materials: `${id.toLowerCase()}.materials.json`, reference: `${id.toLowerCase()}.reference.json`, honourSystem: true });

const appHours = (cur) => sum(cur.competencies, (c) => c.hours) + sum(cur.projects, (p) => p.hours || 0);
const phaseOf = (cur, p) => cur.phases.find((x) => x.id === p).hours;
const itemsHours = (cur, p) => sum(cur.competencies.filter((c) => c.phase === p), (c) => c.hours) + sum(cur.projects.filter((x) => x.phase === p), (x) => x.hours || 0);
const PHASES = [1, 2, 3, 4, 5, 6];

// A copy of a real competency under a new id, for newCompetencies fixtures.
const newComp = (id, hours, phase) => ({ ...structuredClone(raw.competencies.find((c) => c.id === 'AI-12')), id, hours, phase });

// Every term of the reconciliation, computed here from the files and the fixture, not by the app.
function terms(ov = {}, practice = {}) {
  const rawComp = new Map(raw.competencies.map((c) => [c.id, c]));
  const rawProj = new Map(raw.projects.map((p) => [p.id, p]));
  const added = ov.newCompetencies || [];
  const mergedAway = Object.keys(ov.mergeInto || {});
  const t = {
    rawCompetencyHours: sum(raw.competencies, (c) => c.hours),
    rawProjectHours: sum(raw.projects, (p) => p.hours),
    ladderCompetencyHours: sum(lad.competencies, (c) => c.hours),
    practiceProjectHours: sum(practice.miniProjects || [], (m) => m.hours),
    overrideAddedHours: sum(added, (c) => ov.competencies?.[c.id]?.set?.hours ?? c.hours),
    overrideRemovedHours: sum(mergedAway, (id) => (rawComp.get(id) ? rawComp.get(id).hours : ov.competencies?.[id]?.set?.hours ?? added.find((c) => c.id === id)?.hours ?? 0)),
    overrideDeltaHours: 0,
    rawMetaHours: { ...raw.meta, ...(ov.meta?.set || {}) }.hours,
  };
  for (const [id, o] of Object.entries(ov.competencies || {})) if (rawComp.has(id) && !mergedAway.includes(id) && o.set?.hours !== undefined) t.overrideDeltaHours += o.set.hours - rawComp.get(id).hours;
  for (const [id, o] of Object.entries(ov.projects || {})) if (rawProj.has(id) && o.set?.hours !== undefined) t.overrideDeltaHours += o.set.hours - rawProj.get(id).hours;
  t.rawContentHours = t.rawCompetencyHours + t.rawProjectHours;
  t.reconciled = t.rawContentHours + t.ladderCompetencyHours + t.practiceProjectHours + t.overrideAddedHours - t.overrideRemovedHours + t.overrideDeltaHours;
  // Per phase.
  t.phase = Object.fromEntries(PHASES.map((p) => [p, 0]));
  for (const c of raw.competencies) t.phase[c.phase] += c.hours;
  for (const p of raw.projects) t.phase[p.phase] += p.hours;
  for (const c of lad.competencies) t.phase[c.phase] += c.hours;
  for (const m of practice.miniProjects || []) t.phase[m.phase] += m.hours;
  for (const c of added) t.phase[ov.competencies?.[c.id]?.set?.phase ?? c.phase] += ov.competencies?.[c.id]?.set?.hours ?? c.hours;
  for (const id of mergedAway) {
    const c = rawComp.get(id);
    if (c) t.phase[c.phase] -= c.hours;
    else { const n = added.find((x) => x.id === id); if (n) t.phase[ov.competencies?.[id]?.set?.phase ?? n.phase] -= ov.competencies?.[id]?.set?.hours ?? n.hours; }
  }
  // Delta lands at the item's raw phase; a phase move then carries the final hours from the raw phase to the new one.
  for (const [id, o] of Object.entries(ov.competencies || {})) {
    const c = rawComp.get(id);
    if (!c || mergedAway.includes(id)) continue;
    if (o.set?.hours !== undefined) t.phase[c.phase] += o.set.hours - c.hours;
    if (o.set?.phase !== undefined && o.set.phase !== c.phase) { const g = o.set.hours ?? c.hours; t.phase[c.phase] -= g; t.phase[o.set.phase] += g; }
  }
  for (const [id, o] of Object.entries(ov.projects || {})) {
    const p = rawProj.get(id);
    if (!p) continue;
    if (o.set?.hours !== undefined) t.phase[p.phase] += o.set.hours - p.hours;
    if (o.set?.phase !== undefined && o.set.phase !== p.phase) { const g = o.set.hours ?? p.hours; t.phase[p.phase] -= g; t.phase[o.set.phase] += g; }
  }
  return t;
}

// What H-3 asserts, run on the real files and on every fixture below.
function assertConsistent(cur, label) {
  const total = appHours(cur);
  assert.equal(sum(cur.phases, (p) => p.hours), total, `${label}: the phases do not add up to the application total`);
  for (const p of PHASES) assert.equal(phaseOf(cur, p), itemsHours(cur, p), `${label}: phase ${p} is not its competencies plus its projects`);
  assert.equal(cur.meta.hours, total, `${label}: the headline is not the application total`);
}
function assertReconciles(ov, practice, label) {
  const cur = merge(ov, practice);
  const t = terms(ov, practice);
  assert.equal(appHours(cur), t.reconciled, `${label}: the reconciliation does not equal the canonical total`);
  for (const p of PHASES) assert.equal(phaseOf(cur, p), t.phase[p], `${label}: phase ${p} does not reconcile`);
  assertConsistent(cur, label);
  // The app's own reconciliation (the roadmap-check line) agrees with the independent one.
  const ht = Ladder.hourTerms(raw, lad, ov, practice, cur);
  for (const k of ['rawCompetencyHours', 'rawProjectHours', 'rawContentHours', 'ladderCompetencyHours', 'practiceProjectHours', 'overrideAddedHours', 'overrideRemovedHours', 'overrideDeltaHours', 'rawMetaHours']) assert.equal(ht[k], t[k], `${label}: ${k}`);
  assert.equal(ht.mergedAppHours, appHours(cur));
  assert.equal(ht.reconciledHours, ht.mergedAppHours, `${label}: hourTerms does not reconcile`);
  for (const p of PHASES) assert.equal(ht.perPhase[p].reconciled, ht.perPhase[p].canonical, `${label}: hourTerms phase ${p}`);
  return { cur, t };
}

// ─── Task 1: hour measures ─────────────────────────────────────────────────────────────────────────────────
test('H-1 rawContentHours is the raw file\'s own sum', () => {
  const t = terms();
  assert.equal(t.rawContentHours, sum(raw.competencies, (c) => c.hours) + sum(raw.projects, (p) => p.hours));
  const ht = Ladder.hourTerms(raw, lad, {}, {}, merge());
  assert.equal(ht.rawContentHours, t.rawContentHours);
  assert.equal(ht.rawCompetencyHours + ht.rawProjectHours, ht.rawContentHours);
});

test('H-2 with no overrides, the reconciliation equals the canonical total (real files, real practice)', () => {
  const { t } = assertReconciles(realOverrides, realPractice, 'real files');
  assert.equal(t.overrideAddedHours + t.overrideRemovedHours + t.overrideDeltaHours, 0, 'overrides.json is expected to be empty');
});

test('H-2a an existing competency gets +5 h', () => {
  const ov = { competencies: { 'EV-07': { set: { hours: 14 + 5 } } } };
  const base = merge({}, {});
  const { cur, t } = assertReconciles(ov, {}, 'H-2a');
  assert.equal(t.overrideDeltaHours, 5);
  assert.equal(appHours(cur), appHours(base) + 5);
  assert.equal(phaseOf(cur, 2), phaseOf(base, 2) + 5);
});

test('H-2b an existing major project (P4) gets -2 h', () => {
  const ov = { projects: { P4: { set: { hours: 48 } } } };
  const base = merge({}, {});
  const { cur, t } = assertReconciles(ov, {}, 'H-2b');
  assert.equal(t.overrideDeltaHours, -2);
  assert.equal(appHours(cur), appHours(base) - 2);
  assert.equal(phaseOf(cur, 5), phaseOf(base, 5) - 2); // P4 sits in phase 5 since Batch 2
});

test('H-2c a competency added through newCompetencies, and one merged away', () => {
  const ov = { newCompetencies: [newComp('ZZ-01', 7, 3)], mergeInto: { 'AI-12': 'AI-10' } };
  const base = merge({}, {});
  const { cur, t } = assertReconciles(ov, {}, 'H-2c');
  assert.equal(t.overrideAddedHours, 7);
  assert.equal(t.overrideRemovedHours, 4);
  assert.equal(appHours(cur), appHours(base) + 7 - 4);
  assert.equal(phaseOf(cur, 3), phaseOf(base, 3) + 7);
  assert.equal(phaseOf(cur, 2), phaseOf(base, 2) - 4);
  assert.deepEqual(cur.overrideErrors, []);
});

test('H-2d an override that names M1 fails with "project M1 does not exist", and the totals do not change', () => {
  const practice = { miniProjects: [mini('M1', 2, 9)], challenges: [] };
  const base = merge({}, practice);
  const cur = merge({ projects: { M1: { set: { hours: 3 } } } }, practice);
  assert.ok(cur.overrideErrors.includes('overrides: project M1 does not exist'), cur.overrideErrors.join(' | '));
  assert.equal(appHours(cur), appHours(base));
  assert.equal(cur.projects.find((p) => p.id === 'M1').hours, 9);
  assertConsistent(cur, 'H-2d');
});

test('H-2e a competency +3 h and a project -4 h together', () => {
  const ov = { competencies: { 'EV-07': { set: { hours: 17 } } }, projects: { P4: { set: { hours: 46 } } } };
  const base = merge({}, {});
  const { cur, t } = assertReconciles(ov, {}, 'H-2e');
  assert.equal(t.overrideDeltaHours, -1);
  assert.equal(appHours(cur), appHours(base) - 1);
  assert.equal(phaseOf(cur, 2), phaseOf(base, 2) + 3);
  assert.equal(phaseOf(cur, 5), phaseOf(base, 5) - 4); // P4 sits in phase 5 since Batch 2
});

test('H-2g a competency moved from phase 2 to phase 3 changes no total', () => {
  const ov = { competencies: { 'EV-07': { set: { phase: 3 } } } };
  const base = merge({}, {});
  const { cur } = assertReconciles(ov, {}, 'H-2g');
  assert.equal(appHours(cur), appHours(base));
  assert.equal(phaseOf(cur, 2), phaseOf(base, 2) - 14);
  assert.equal(phaseOf(cur, 3), phaseOf(base, 3) + 14);
});

test('H-2h a competency merged away removes its hours and leaves the absorbing one unchanged', () => {
  const ov = { mergeInto: { 'AI-12': 'AI-10' } };
  const base = merge({}, {});
  const { cur, t } = assertReconciles(ov, {}, 'H-2h');
  assert.equal(t.overrideRemovedHours, 4);
  assert.equal(appHours(cur), appHours(base) - 4);
  assert.equal(cur.competencies.find((c) => c.id === 'AI-10').hours, base.competencies.find((c) => c.id === 'AI-10').hours);
  assert.equal(cur.competencies.some((c) => c.id === 'AI-12'), false);
});

test('H-3 the phases add up to the application total, and each phase is its competencies plus its projects (real files, with and without practice)', () => {
  assertConsistent(merge(realOverrides, realPractice), 'real');
  assertConsistent(merge({}, {}), 'no practice');
  assertConsistent(merge({}, { miniProjects: [mini('M1', 2, 9), mini('M3', 5, 18, ['EV-15'])], challenges: [challenge('CH1', 45)] }), 'fixture practice');
});

test('H-3 a build can never ship a partly patched curriculum: the build runs roadmap-check first, and it exits 1 on an override error', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('package.json', root), 'utf8'));
  const steps = pkg.scripts.build.split('&&').map((s) => s.trim());
  assert.match(steps[0], /rmSync\('dist'/);
  assert.equal(steps[1], 'node scripts/roadmap-check.mjs');
  const cur = merge({ projects: { P9: { set: { hours: 1 } } } }, {});
  assert.ok(cur.overrideErrors.length > 0);
  const check = fs.readFileSync(new URL('scripts/roadmap-check.mjs', root), 'utf8');
  assert.match(check, /cur\.overrideErrors\.map/);
  assert.match(check, /process\.exit\(1\)/);
});

// ─── Task 2: the practice merge ────────────────────────────────────────────────────────────────────────────
test('PR-2 a mini-project gets kind "mini" and its competencies list it; the majors get kind "major"', () => {
  const cur = merge({}, { miniProjects: [mini('M1', 2, 9, ['AI-20', 'EV-07'])], challenges: [] });
  assert.equal(cur.projects.find((p) => p.id === 'M1').kind, 'mini');
  for (const p of cur.projects.filter((x) => /^P\d$/.test(x.id))) assert.equal(p.kind, 'major');
  for (const id of ['AI-20', 'EV-07']) assert.ok(cur.competencies.find((c) => c.id === id).projects.includes('M1'));
  const others = cur.competencies.filter((c) => !['AI-20', 'EV-07'].includes(c.id));
  assert.ok(others.every((c) => !c.projects.includes('M1')));
  assert.deepEqual(cur.projects.map((p) => p.id), ['P1', 'P2', 'P3', 'P4', 'P5', 'M1']);
});

test('PR-3 P1-P5 are unchanged by a practice fixture', () => {
  const base = merge({}, {});
  const cur = merge({}, { miniProjects: [mini('M1', 2, 9), mini('M3', 5, 18, ['EV-15'])], challenges: [challenge('CH1', 45)] });
  for (const id of ['P1', 'P2', 'P3', 'P4', 'P5']) {
    const { kind, ...was } = base.projects.find((p) => p.id === id);
    const { kind: k2, ...now } = cur.projects.find((p) => p.id === id);
    assert.deepEqual(now, was);
    assert.equal(k2, 'major');
    assert.equal(kind, 'major');
  }
});

test('PR-4 a mini-project of 9 h in phase 2 raises phase 2 by exactly 9; challenge minutes are not counted', () => {
  const base = merge({}, {});
  const cur = merge({}, { miniProjects: [mini('M1', 2, 9)], challenges: [challenge('CH1', 45), challenge('CH2', 40)] });
  assert.equal(phaseOf(cur, 2), phaseOf(base, 2) + 9);
  for (const p of [1, 3, 4, 5, 6]) assert.equal(phaseOf(cur, p), phaseOf(base, p));
  assert.equal(appHours(cur), sum(cur.phases, (p) => p.hours));
  assert.equal(appHours(cur), appHours(base) + 9);
  assert.equal(cur.meta.hours, appHours(base) + 9);
});

test('PR-5 curriculum.challenges is the fixture\'s challenges', () => {
  const challenges = [challenge('CH1', 45), challenge('CH2', 40)];
  assert.deepEqual(merge({}, { miniProjects: [], challenges }).challenges, challenges);
  assert.deepEqual(merge({}, {}).challenges, []);
});

test('PR-6 a fixture containing M2 is rejected: "M2 is reserved (rejected candidate)"', () => {
  const cur = merge({}, { miniProjects: [mini('M2', 3, 5)], challenges: [] });
  assert.ok(cur.practiceMergeErrors.some((e) => /M2 is reserved \(rejected candidate\)/.test(e)), cur.practiceMergeErrors.join(' | '));
  assert.equal(cur.projects.some((p) => p.id === 'M2'), false);
});

// ─── Task 3: validation ────────────────────────────────────────────────────────────────────────────────────
const rootDir = fileURLToPath(root);
const topicTitlesOf = (id) => { const out = []; const walk = (ns) => { for (const n of ns || []) { out.push(n.t); walk(n.kids); } }; walk(raw.competencies.find((c) => c.id === id).tree); return out; };

// A valid practice fixture: M1, M3 (a simulation), CH1 (diagnostic) and CH6 (defence).
const M3_PREREQS = ['P2', 'EV-13', 'EV-15', 'GV-14', 'AI-28', 'EV-11', 'GV-08'];
const basePractice = () => ({
  live: false,
  miniProjects: [
    { ...mini('M1', 2, 9, ['AI-20', 'EV-07', 'EV-14']), recommended: ['AI-31'] },
    { ...mini('M3', 5, 18, ['EV-15', 'GV-14', 'AI-28']), prereqs: M3_PREREQS, recommended: ['P4', 'AI-29', 'PM-17', 'EV-16'], simulation: true, evidenceLabel: Ladder.SIMULATION_EVIDENCE_LABEL, kitUrl: '' },
  ],
  challenges: [
    challenge('CH1', 45),
    { ...challenge('CH6', 60), type: 'defence', phase: 5, bestAfter: ['P4'], domain: 'own', format: 'qa10', rubric: [{ key: 'a', label: 'A', weight: 60 }, { key: 'b', label: 'B', weight: 40 }] },
  ],
});
const baseMerge = merge({}, {});
const runPractice = (practice) => {
  const cur = mergeLadder(raw, lad, {}, practice).curriculum;
  return [...cur.practiceMergeErrors, ...Ladder.practiceErrors(cur, baseMerge)];
};
const mut = (fn) => { const p = basePractice(); fn(p); return p; };
const expectOne = (practice, re, label = '') => {
  const e = runPractice(practice);
  assert.equal(e.length, 1, `${label} expected exactly one error, got ${e.length}: ${e.join(' | ')}`);
  assert.match(e[0], re, label);
};

test('PV-0 the valid fixture has no errors, and the verbatim labels are exactly the plan\'s words', () => {
  assert.deepEqual(runPractice(basePractice()), []);
  assert.equal(Ladder.SIMULATION_EVIDENCE_LABEL, 'Self-study controlled simulation. It shows operational reasoning, incident handling and release discipline against faults you did not choose. It is not an independently proctored blind test, and not evidence of operating a production AI product with real users.');
  assert.equal(Ladder.CHALLENGE_LABEL, "Self-study, honour system. The reference answers are in this site's public source. The app shows them only after you submit, but it does not protect them.");
});

test('PV-1 mini-project ids must be M1 or M3; M2 is reserved', () => {
  expectOne(mut((p) => { p.miniProjects[0].id = 'M5'; }), /mini-project ids must be M1 or M3/);
  expectOne(mut((p) => { p.miniProjects.push(mini('M2', 3, 5)); }), /M2 is reserved \(rejected candidate\)/);
  // The same rule when a curriculum that already holds M2 is validated directly.
  const cur = mergeLadder(raw, lad, {}, basePractice()).curriculum;
  const m1 = cur.projects.find((p) => p.id === 'M1');
  const e = Ladder.practiceErrors({ ...cur, projects: [...cur.projects, { ...m1, id: 'M2' }] });
  assert.equal(e.length, 1, e.join(' | '));
  assert.match(e[0], /M2 is reserved \(rejected candidate\)/);
});

test('PV-2 the prerequisite closure stays within the mini-project\'s phase, with M1 free of projects and M3 holding P2 but not P3 or P4', () => {
  expectOne(mut((p) => { p.miniProjects[0].prereqs = ['AI-22']; }), /closure reaches past phase 2: .*AI-22/, 'M1 reaching phase 3');
  expectOne(mut((p) => { p.miniProjects[0].prereqs = ['EV-07', 'P1']; }), /closure contains a project: P1/, 'M1 with a project');
  expectOne(mut((p) => { p.miniProjects[1].prereqs = M3_PREREQS.filter((x) => x !== 'P2'); }), /closure must contain P2/, 'M3 without P2');
  expectOne(mut((p) => { p.miniProjects[1].prereqs = [...M3_PREREQS, 'P4']; }), /closure must not contain P4/, 'M3 with P4');
  expectOne(mut((p) => { p.miniProjects[1].phase = 4; }), /closure reaches past phase 4/, 'M3 placed too early');
});

test('PV-3 challenge rubric weights add up to 100', () => {
  expectOne(mut((p) => { p.challenges[0].rubric = [{ key: 'a', label: 'A', weight: 60 }, { key: 'b', label: 'B', weight: 35 }]; }), /weights must add up to 100, they add up to 95/);
});

test('PV-4 and PV-16 bestAfter, prereqs, recommended and competencies ids must exist', () => {
  expectOne(mut((p) => { p.challenges[0].bestAfter = ['XX-99']; }), /bestAfter XX-99 does not exist/);
  expectOne(mut((p) => { p.miniProjects[0].recommended = ['XX-99']; }), /recommended XX-99 does not exist/);
  expectOne(mut((p) => { p.miniProjects[0].prereqs = ['XX-99']; }), /prereqs XX-99 does not exist/);
  expectOne(mut((p) => { p.miniProjects[0].competencies = ['XX-99']; }), /competencies XX-99 does not exist/);
});

test('PV-5 no practice id appears in any prereqs', () => {
  const cur = mergeLadder(raw, lad, {}, basePractice()).curriculum;
  const bad = structuredClone(cur);
  bad.competencies.find((c) => c.id === 'AI-31').prereqs.push('M1');
  const e = Ladder.practiceErrors(bad);
  assert.equal(e.length, 1, e.join(' | '));
  assert.match(e[0], /M1 is a prerequisite of AI-31/);
  expectOne(mut((p) => { p.miniProjects[1].prereqs = [...M3_PREREQS, 'M1']; }), /M1 is a prerequisite of M3/);
  expectOne(mut((p) => { p.miniProjects[1].prereqs = [...M3_PREREQS, 'CH1']; }), /CH1 is a prerequisite of M3/);
});

test('PV-6 a simulation needs the verbatim evidence label', () => {
  expectOne(mut((p) => { p.miniProjects[1].evidenceLabel = `${Ladder.SIMULATION_EVIDENCE_LABEL} Ish.`; }), /simulation needs the verbatim evidence label/);
  expectOne(mut((p) => { delete p.miniProjects[1].evidenceLabel; }), /simulation needs the verbatim evidence label/);
});

test('PV-9 every challenge has honourSystem: true', () => {
  expectOne(mut((p) => { p.challenges[0].honourSystem = false; }), /honourSystem must be true/);
});

test('PV-12 challenge type is diagnostic or defence, and a defence has domain "own" and format "qa10"', () => {
  expectOne(mut((p) => { p.challenges[0].type = 'quiz'; }), /type must be "diagnostic" or "defence"/);
  expectOne(mut((p) => { p.challenges[1].domain = 'insurance claims'; }), /defence challenge must have domain "own"/);
  expectOne(mut((p) => { p.challenges[1].format = 'text'; }), /defence challenge must have format "qa10"/);
});

test('PV-13 mini-project fields and their types: one bad field, one error', () => {
  const bad = { name: '', summary: 5, phase: 7, hours: 0, prereqs: 'EV-07', recommended: [3], competencies: [], deliverables: [], criteria: [''], independence: null, simulation: 'yes', evidenceLabel: 5, kitUrl: 'http://example.com' };
  for (const [field, value] of Object.entries(bad)) expectOne(mut((p) => { p.miniProjects[1][field] = value; }), new RegExp(`practice M3: ${field} `), `field ${field}`);
  for (const v of [61, 1.5, '9']) expectOne(mut((p) => { p.miniProjects[0].hours = v; }), /hours must be an integer from 1 to 60/);
  for (const v of [0, 7, 2.5]) expectOne(mut((p) => { p.miniProjects[0].phase = v; }), /phase must be an integer from 1 to 6/);
  for (const field of ['name', 'summary', 'phase', 'hours', 'prereqs', 'recommended', 'competencies', 'deliverables', 'criteria', 'independence']) expectOne(mut((p) => { delete p.miniProjects[0][field]; }), new RegExp(`practice M1: missing ${field}`), `missing ${field}`);
  expectOne(mut((p) => { p.miniProjects[0].extra = 1; }), /practice M1: unknown field extra/);
  // The optional fields may be left out, and a kit URL may be empty or https.
  assert.deepEqual(runPractice(mut((p) => { p.miniProjects[1].kitUrl = 'https://example.com/kit'; })), []);
  assert.deepEqual(runPractice(mut((p) => { delete p.miniProjects[1].kitUrl; delete p.miniProjects[1].simulation; delete p.miniProjects[1].evidenceLabel; })), []);
  // practice.json never carries kind (the merge sets it), nor extra top-level keys.
  assert.deepEqual(Ladder.practiceFileErrors(basePractice()), []);
  assert.equal(Ladder.practiceFileErrors({ ...basePractice(), extra: [] }).length, 1);
  assert.equal(Ladder.practiceFileErrors(mut((p) => { p.miniProjects[0].kind = 'major'; })).length, 1);
});

test('PV-14 challenge fields and their types: one bad field, one error', () => {
  const bad = { title: '', phase: 0, bestAfter: [], minutes: 19, domain: 5, format: 'audio', objective: '', brief: null, rubric: 'x', materials: 'notes.txt', reference: 'Ref File.json', honourSystem: 'yes' };
  for (const [field, value] of Object.entries(bad)) expectOne(mut((p) => { p.challenges[0][field] = value; }), new RegExp(`practice CH1: ${field} `), `field ${field}`);
  for (const v of [61, 19.5]) expectOne(mut((p) => { p.challenges[0].minutes = v; }), /minutes must be an integer from 20 to 60/);
  for (const field of Object.keys(bad)) expectOne(mut((p) => { delete p.challenges[0][field]; }), new RegExp(`practice CH1: missing ${field}`), `missing ${field}`);
  expectOne(mut((p) => { p.challenges[0].extra = 1; }), /practice CH1: unknown field extra/);
  expectOne(mut((p) => { p.challenges[0].rubric = [{ key: 'a', label: 'A', weight: 50 }, { key: 'a', label: 'B', weight: 50 }]; }), /rubric must have unique keys/);
  expectOne(mut((p) => { p.challenges[0].rubric = [{ key: 'a', label: 'A', weight: 50.5 }, { key: 'b', label: 'B', weight: 49.5 }]; }), /rubric must hold only/);
});

test('PV-15 no duplicate ids within practice, or against competency, project, phase or resource ids', () => {
  expectOne(mut((p) => { p.miniProjects.push(mini('M1', 2, 5)); }), /practice M1: duplicate id within practice/);
  expectOne(mut((p) => { p.challenges.push(challenge('CH1', 30)); }), /practice CH1: duplicate id within practice/);
  expectOne(mut((p) => { p.challenges[0].id = 'EV-07'; }), /practice EV-07: duplicates a competency id/);
  expectOne(mut((p) => { p.miniProjects[0].id = 'P1'; }), /practice P1: duplicates a project id/);
  expectOne(mut((p) => { p.challenges[0].id = raw.resources[0].id; }), /duplicates a resource id/);
  // A phase id is a number, so the only way to clash is a numeric string.
  const cur = mergeLadder(raw, lad, {}, basePractice()).curriculum;
  const e = Ladder.practiceErrors({ ...cur, challenges: [{ ...cur.challenges[0], id: '3' }, cur.challenges[1]] });
  assert.deepEqual(e.filter((x) => /duplicates a phase id/.test(x)).length, 1, e.join(' | '));
});

test('PV-17 the practice merge only appends the mini-project id to the listed competencies', () => {
  const cur = mergeLadder(raw, lad, {}, basePractice()).curriculum;
  assert.deepEqual(Ladder.practiceErrors(cur, baseMerge), []);
  const changed = structuredClone(cur);
  changed.competencies.find((c) => c.id === 'EV-02').hours += 1;
  let e = Ladder.practiceErrors(changed, baseMerge);
  assert.equal(e.length, 1, e.join(' | '));
  assert.match(e[0], /EV-02 changed beyond its project list/);
  const extra = structuredClone(cur);
  extra.competencies.find((c) => c.id === 'EV-02').projects.push('M1');
  e = Ladder.practiceErrors(extra, baseMerge);
  assert.equal(e.length, 1, e.join(' | '));
  assert.match(e[0], /EV-02 projects .* are not its previous list plus the mini-projects that credit it/);
  const reordered = structuredClone(cur);
  reordered.competencies.find((c) => c.id === 'EV-07').projects.reverse();
  e = Ladder.practiceErrors(reordered, baseMerge);
  assert.equal(e.length, 1, e.join(' | '));
  const major = structuredClone(cur);
  major.projects.find((p) => p.id === 'P2').hours += 1;
  e = Ladder.practiceErrors(major, baseMerge);
  assert.equal(e.length, 1, e.join(' | '));
  assert.match(e[0], /major projects differ/);
});

test('PV-10 reference files are imported only by src/roadmap/ChallengeReference.jsx (static scan)', () => {
  const REFERENCE = /\.reference\.json|challenge-reference|challenges\/[^'"`\s]*reference/i;
  const violations = (files) => files.filter(({ file, text }) => !/(^|\/)ChallengeReference\.jsx$/.test(file) && REFERENCE.test(text)).map((x) => x.file);
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  const files = walk(path.join(rootDir, 'src')).filter((f) => /\.(jsx?|mjs|css)$/.test(f)).map((file) => ({ file: path.relative(rootDir, file).replaceAll('\\', '/'), text: fs.readFileSync(file, 'utf8') }));
  assert.deepEqual(violations(files), []);
  // The scan itself works.
  assert.deepEqual(violations([{ file: 'src/roadmap/ChallengeDetail.jsx', text: "import r from '../content/roadmap/challenges/ch1.reference.json';" }]), ['src/roadmap/ChallengeDetail.jsx']);
  assert.deepEqual(violations([{ file: 'src/roadmap/ChallengeReference.jsx', text: "import.meta.glob('../content/roadmap/challenges/*.reference.json')" }]), []);
});

test('Ajv is a build-time dependency only: no file under src/ imports it', () => {
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
  const importers = walk(path.join(rootDir, 'src')).filter((f) => /\.(jsx?|mjs|ts|tsx)$/.test(f) && /(from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)['"`]ajv/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(importers, []);
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  assert.ok(pkg.devDependencies.ajv, 'ajv is a devDependency');
  assert.equal(pkg.dependencies.ajv, undefined, 'ajv must not be a runtime dependency');
});

// ─── The overrides schema, through the real scripts ───────────────────────────────────────────────────────
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-ov-'));
let fixtureNo = 0;
const writeOverrides = (ov) => { const f = path.join(tmpDir, `overrides-${fixtureNo += 1}.json`); fs.writeFileSync(f, JSON.stringify(ov)); return f; };
const check = (ov) => {
  const r = spawnSync(process.execPath, ['scripts/roadmap-check.mjs'], { cwd: rootDir, env: { ...process.env, ROADMAP_OVERRIDES_FILE: writeOverrides(ov) }, encoding: 'utf8' });
  return { status: r.status, out: `${r.stdout}\n${r.stderr}` };
};
// `npm run build` with a fixture: it must fail, and no dist/ may remain, even though one was there before. A real
// dist/ that already exists is copied to the temp folder first and put back afterwards (never renamed: a dev server
// watching the project folder can lock a renamed directory on Windows).
const distDir = path.join(rootDir, 'dist');
function withStaleDist(run) {
  const backup = path.join(tmpDir, 'dist-backup');
  const hadDist = fs.existsSync(distDir);
  if (hadDist) fs.cpSync(distDir, backup, { recursive: true });
  try { return run(); } finally {
    fs.rmSync(distDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    if (hadDist) { fs.cpSync(backup, distDir, { recursive: true }); fs.rmSync(backup, { recursive: true, force: true }); }
  }
}
function buildWith(ov) {
  fs.rmSync(distDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  fs.mkdirSync(distDir);
  fs.writeFileSync(path.join(distDir, 'sentinel.txt'), 'stale build');
  const r = spawnSync('npm run build', { cwd: rootDir, env: { ...process.env, ROADMAP_OVERRIDES_FILE: writeOverrides(ov) }, encoding: 'utf8', shell: true });
  return { status: r.status, out: `${r.stdout}\n${r.stderr}`, distExists: fs.existsSync(distDir) };
}
const realTopic = topicTitlesOf('EV-10')[0];

test('H-2f an invalid override fails the build in every way, and no dist/ is left behind', { timeout: 180000 }, () => {
  const fixtures = {
    'a nonexistent target': [{ competencies: { 'EV-99': { set: { hours: 5 } } } }, /overrides target: competency EV-99 does not exist/, /overrides schema:/],
    'an unknown top-level key': [{ newProjects: { P9: { name: 'x' } } }, /overrides schema: \(top level\) must NOT have additional properties "newProjects"/],
    'an unknown nested key in a fixed-shape object': [{ competencies: { 'EV-10': { treeEdit: { [realTopic]: { renme: 'x' } } } } }, /overrides schema: \/competencies\/EV-10\/treeEdit\/.* must NOT have additional properties "renme"/],
    'a map key that breaks its pattern': [{ competencies: { ev03: { set: { hours: 3 } } } }, /overrides schema: \/competencies property name must be valid "ev03"/],
    'a malformed shape': [{ competencies: { 'EV-10': { replace: 'x' } } }, /overrides schema: \/competencies\/EV-10\/replace must be object/],
  };
  withStaleDist(() => {
    for (const [label, [ov, expected, notExpected]] of Object.entries(fixtures)) {
      const r = buildWith(ov);
      assert.notEqual(r.status, 0, `${label}: the build must fail`);
      assert.equal(r.distExists, false, `${label}: no dist/ may remain`);
      assert.match(r.out, expected, label);
      if (notExpected) assert.doesNotMatch(r.out, notExpected, label);
    }
  });
});

test('H-2i valid dynamic keys are accepted: a real topic title, EV-10, a real resource id, and both mergeInto forms', () => {
  const ev10 = raw.competencies.find((c) => c.id === 'EV-10');
  const punctuated = topicTitlesOf('EV-10').find((t) => /[ ,:()'/-]/.test(t) && t.includes(' ')) || realTopic;
  const resId = ev10.learn[0].res;
  const target = topicTitlesOf('AI-10')[0];
  // The overrides schema takes the Batch 1 competency shape: the Batch 2 fields (layer, rank, visualDecision, learn position, order, scope, purpose, visual) are not allowed in an override.
  const synthetic = (id, topic) => { const { layer: _l, rank: _r, visualDecision: _v, ...c } = structuredClone(raw.competencies.find((x) => x.id === 'AI-12')); return { ...c, learn: c.learn.map(({ res, tier, use, free }) => ({ res, tier, use, ...(free ? { free } : {}) })), id, hours: 5, phase: 2, tree: [{ t: topic, type: 'concept', id: `${id}/topic` }], topics: [topic] }; };
  const ov = {
    newCompetencies: [synthetic('ZZ-98', 'Synthetic topic A'), synthetic('ZZ-99', 'Synthetic topic B')],
    mergeInto: { 'ZZ-98': 'AI-10', 'ZZ-99': { to: 'AI-10', fold: { 'Synthetic topic B': target } } },
    competencies: { 'EV-10': { learnUse: { [resId]: 'Fixture use text.' }, treeEdit: { [punctuated]: { type: 'skill' } } } },
  };
  assert.match(punctuated, / /);
  const r = check(ov);
  assert.equal(r.status, 0, r.out);
  assert.doesNotMatch(r.out, /overrides (schema|target):/);
  assert.deepEqual(merge(ov, {}).overrideErrors, []);
  // The build runs exactly this check first: see the H-3 test on the build script. A nested full build is not run
  // here (it would recurse into npm test); `npm run build` itself is the end-to-end proof.
});

test('H-2j an empty, blank or space-trailing treeEdit key, and an extra mergeInto property, each fail with "overrides schema:"', () => {
  const fixtures = [
    { competencies: { 'EV-10': { treeEdit: { '': { drop: true } } } } },
    { competencies: { 'EV-10': { treeEdit: { '   ': { drop: true } } } } },
    { competencies: { 'EV-10': { treeEdit: { [`${realTopic} `]: { drop: true } } } } },
    { mergeInto: { 'AI-12': { to: 'AI-10', fold: {}, why: 'because' } } },
  ];
  for (const ov of fixtures) {
    const r = check(ov);
    assert.notEqual(r.status, 0, JSON.stringify(ov));
    assert.match(r.out, /overrides schema:/, JSON.stringify(ov));
  }
});

test('H-2k a fold with a blank key or a space-trailing value fails with "overrides schema:"; a fold naming a missing topic fails with "overrides target:"', () => {
  for (const fold of [{ '   ': 'Some topic' }, { 'Some topic': 'Target ' }]) {
    const r = check({ mergeInto: { 'AI-12': { to: 'AI-10', fold } } });
    assert.notEqual(r.status, 0);
    assert.match(r.out, /overrides schema:/);
  }
  const r = check({ mergeInto: { 'AI-12': { to: 'AI-10', fold: { 'No such topic': 'Nor this one' } } } });
  assert.notEqual(r.status, 0);
  assert.match(r.out, /overrides target: AI-12 has no topic "No such topic" to fold/);
  assert.doesNotMatch(r.out, /overrides schema:/);
});

test('H-4 roadmap-check prints the reconciliation line with every term, and warns (does not fail) when rawMetaHours differs from rawContentHours', () => {
  const t = terms(realOverrides, realPractice);
  const n = (x) => x.toLocaleString('en-US');
  const r = spawnSync(process.execPath, ['scripts/roadmap-check.mjs'], { cwd: rootDir, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const line = r.stdout.split('\n').find((l) => l.includes('hours: raw content'));
  assert.ok(line, r.stdout);
  assert.ok(line.includes(`raw content ${n(t.rawContentHours)} + ladder ${n(t.ladderCompetencyHours)} + practice ${n(t.practiceProjectHours)} + overrides added ${n(t.overrideAddedHours)} - merged away ${n(t.overrideRemovedHours)} + changed ${n(t.overrideDeltaHours)} = ${n(t.reconciled)}`), line);
  if (t.rawMetaHours !== t.rawContentHours) assert.match(r.stderr, new RegExp(`rawMetaHours ${n(t.rawMetaHours)} is not rawContentHours ${n(t.rawContentHours)}`));
  // With meta.hours set equal to the content, there is no warning and the total does not move.
  const ok = check({ meta: { set: { hours: t.rawContentHours } } });
  assert.equal(ok.status, 0, ok.out);
  assert.doesNotMatch(ok.out, /rawMetaHours/);
  assert.ok(ok.out.includes(`= ${n(t.reconciled)}`));
  assert.ok(r.stderr.includes('rawMetaHours') || t.rawMetaHours === t.rawContentHours);
  // No test compares rawMetaHours with the merged total: the headline is the merged total whatever meta.hours says.
  assert.equal(merge({ meta: { set: { hours: 1 } } }, realPractice).meta.hours, appHours(merge({}, realPractice)));
});

test.after(() => fs.rmSync(tmpDir, { recursive: true, force: true }));

// ─── Task 4: the real content ──────────────────────────────────────────────────────────────────────────────
const { sanitize } = await import('../src/roadmap/store.js');
const real = mergeLadder(raw, lad, realOverrides, realPractice).curriculum;
const realIdx = L.indexCurriculum(real);
const guardBaseline = JSON.parse(fs.readFileSync(new URL('scripts/fixtures/p1p5-baseline.json', root), 'utf8'));
const APPROVED_CREDIT = { M1: ['AI-20', 'EV-07', 'EV-14'], M3: ['EV-15', 'GV-14', 'AI-28'] };

test('PC-1 the mini-projects are M1 and M3, there are six challenges, and practiceErrors is empty', () => {
  assert.deepEqual(realPractice.miniProjects.map((m) => m.id), ['M1', 'M3']);
  assert.equal(realPractice.challenges.length, 6);
  assert.deepEqual(realPractice.challenges.map((c) => c.id), ['CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6']);
  assert.deepEqual(Ladder.practiceFileErrors(realPractice), []);
  assert.deepEqual(real.practiceMergeErrors, []);
  // A fresh merge: indexCurriculum (used for realIdx below) adds fields to the competencies it indexes.
  assert.deepEqual(Ladder.practiceErrors(merge(realOverrides, realPractice), merge(realOverrides, {})), []);
  assert.deepEqual(real.overrideErrors, []);
});

test('PC-1 the content matches the approved table (phase, hours, links, kit, challenge table)', () => {
  const m1 = realPractice.miniProjects[0];
  const m3 = realPractice.miniProjects[1];
  assert.deepEqual([m1.name, m1.phase, m1.hours, m1.prereqs, m1.recommended], ['Refund-request extraction app', 2, 9, ['EV-07'], ['AI-31']]);
  assert.deepEqual([m3.name, m3.phase, m3.hours, m3.prereqs, m3.recommended], ['Operations lifecycle', 5, 18, ['P2', 'EV-13', 'EV-15', 'GV-14', 'AI-28', 'EV-11', 'GV-08'], ['P4', 'AI-29', 'PM-17', 'EV-16']]);
  assert.equal(m3.simulation, true);
  assert.equal(m3.evidenceLabel, Ladder.SIMULATION_EVIDENCE_LABEL);
  assert.equal(m3.kitUrl, '');
  const table = { CH1: ['diagnostic', 'EV-14', 2, 45, 'insurance claims', 'text'], CH2: ['diagnostic', 'PM-12', 2, 40, 'telecom support', 'text'], CH3: ['diagnostic', 'EV-04', 3, 45, 'HR policy assistant', 'text'], CH4: ['diagnostic', 'GV-15', 4, 40, 'bank operations', 'text'], CH5: ['diagnostic', 'EV-16', 5, 30, 'retail assistant', 'text'], CH6: ['defence', 'P4', 5, 60, 'own', 'qa10'] };
  for (const c of realPractice.challenges) {
    const [type, after, phase, minutes, domain, format] = table[c.id];
    assert.deepEqual([c.type, c.bestAfter, c.phase, c.minutes, c.domain, c.format, c.honourSystem], [type, [after], phase, minutes, domain, format, true], c.id);
    assert.equal(c.rubric.reduce((a, r) => a + r.weight, 0), 100, `${c.id} rubric`);
  }
  const weights = (id) => realPractice.challenges.find((c) => c.id === id).rubric.map((r) => r.weight);
  assert.deepEqual(weights('CH1'), [40, 30, 20, 10]);
  assert.deepEqual(weights('CH2'), [40, 30, 20, 10]);
  assert.deepEqual(weights('CH3'), [50, 30, 20]);
  assert.deepEqual(weights('CH4'), [40, 30, 20, 10]);
  assert.deepEqual(weights('CH5'), [30, 40, 20, 10]);
  assert.deepEqual(weights('CH6'), [40, 30, 20, 10]);
});

test('PC-1 the new practice hours: 9 + 18 computed from the file, and H-2 / H-3 hold with the real practice.json', () => {
  const t = terms(realOverrides, realPractice);
  assert.equal(t.practiceProjectHours, 9 + 18);
  assertReconciles(realOverrides, realPractice, 'real content');
  const base = merge(realOverrides, {});
  assert.equal(appHours(real), appHours(base) + 27);
  assert.equal(phaseOf(real, 2), phaseOf(base, 2) + 9);
  assert.equal(phaseOf(real, 5), phaseOf(base, 5) + 18);
  assert.equal(appHours(real), sum(real.phases, (p) => p.hours));
  assert.equal(real.meta.hours, appHours(real));
});

test('CR-1 M3 credits exactly EV-15, GV-14 and AI-28; GV-08 keeps its baseline projects and is an M3 prerequisite', () => {
  const m3 = real.projects.find((p) => p.id === 'M3');
  assert.deepEqual(m3.competencies, ['EV-15', 'GV-14', 'AI-28']);
  const gv08 = real.competencies.find((c) => c.id === 'GV-08');
  assert.deepEqual(gv08.projects, guardBaseline.competencies['GV-08'].projects);
  assert.ok(!gv08.projects.includes('M3'));
  assert.ok(m3.prereqs.includes('GV-08'));
});

test('CR-2 the credited ids of every mini-project equal the approved lists, in both directions, and no other competency changes', () => {
  for (const m of real.projects.filter((p) => p.kind === 'mini')) {
    assert.deepEqual(m.competencies, APPROVED_CREDIT[m.id], m.id);
    const listing = real.competencies.filter((c) => c.projects.includes(m.id)).map((c) => c.id).sort();
    assert.deepEqual(listing, [...APPROVED_CREDIT[m.id]].sort(), `${m.id} is listed by the wrong competencies`);
  }
  assert.deepEqual(Object.keys(APPROVED_CREDIT), real.projects.filter((p) => p.kind === 'mini').map((p) => p.id));
});

test('PC-3 while kitUrl is empty, M3 reports startable: false with the "kit not ready" reason; M1 and the majors are startable', () => {
  assert.equal(realPractice.miniProjects.find((m) => m.id === 'M3').kitUrl, '');
  const views = L.projectViews(realIdx, sanitize(null, real));
  const m3 = views.find((v) => v.id === 'M3');
  assert.equal(m3.kind, 'mini');
  assert.equal(m3.startable, false);
  assert.equal(m3.startableReason, "The simulator kit is not ready yet. This mini-project can't be started.");
  assert.equal(views.find((v) => v.id === 'M1').startable, true);
  assert.equal(views.find((v) => v.id === 'P1').startable, undefined);
  // With a kit URL, M3 is startable.
  const ready = mergeLadder(raw, lad, realOverrides, { ...realPractice, miniProjects: realPractice.miniProjects.map((m) => (m.id === 'M3' ? { ...m, kitUrl: 'https://example.com/kit' } : m)) }).curriculum;
  assert.equal(L.projectViews(L.indexCurriculum(ready), sanitize(null, ready)).find((v) => v.id === 'M3').startable, true);
});

test('Content rules: no personal detail, no product name, no em or en dashes, no tied wording in the practice copy', () => {
  const text = JSON.stringify(realPractice);
  assert.doesNotMatch(text, /—|–/, 'no em or en dashes');
  assert.doesNotMatch(text, /dealer|dealership|rooftop|\bVINs?\b|\bBDC\b|\bDMS\b|service advisor|TargetCRM|Notify360|SaaS|Perseus|Constellation|Mahmood|Shironigun/i);
  assert.doesNotMatch(text, /\bI\b|\bmy\b/i, 'product voice, not first person');
});

test('PV-null a null entry in challenges or projects is an error, not a crash', () => {
  const cur = mergeLadder(raw, lad, {}, basePractice()).curriculum;
  for (const [key, label] of [['challenges', 'challenge'], ['projects', 'project']]) {
    const bad = { ...cur, [key]: [null, ...cur[key]] };
    const e = Ladder.practiceErrors(bad, baseMerge);
    assert.ok(e.includes(`practice: ${label} entry 0 is not an object`), e.join(' | '));
  }
  assert.ok(Ladder.practiceFileErrors({ ...basePractice(), miniProjects: [null] }).includes('practice.json: miniProjects entry 0 is not an object'));
  assert.ok(Ladder.practiceFileErrors({ ...basePractice(), challenges: [null, 5] }).includes('practice.json: challenges entry 1 is not an object'));
  assert.equal(runPractice(mut((p) => { p.miniProjects.push(null); p.challenges.push(null); })).length > 0, true, 'merge with null entries does not throw');
});
