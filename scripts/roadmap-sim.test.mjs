// Batch 8b (B8-10): a seeded, deterministic learner over the real store and logic. 300 actions, mostly following Next up, with detours:
// tick and untick units, the exercise, criteria, evidence, Demonstrated, a review, sessions, focus, the pillar filter, and one export and
// import of a backup halfway. After EVERY action the invariants below are asserted; a failure prints the seed, the initial state and the
// action log, so it can be replayed. Randomness is a small seeded generator (never Math.random). Real store with a stand-in
// localStorage, one store instance per run (as roadmap-rg1.test.mjs). Run: npm test. Nothing touches a browser or the network.
import { test, mock, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';
import { independent, meaningful, rankOf } from './lib/independent.mjs';

const storage = new Map();
globalThis.localStorage = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => { storage.set(k, String(v)); }, removeItem: (k) => storage.delete(k) };
globalThis.window = { addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false }), location: { search: '', hash: '' } };
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };
let exported = null; // the file the export button would download
globalThis.Blob = class { constructor(parts) { exported = parts.join(''); } };
URL.createObjectURL = () => 'blob:sim';
URL.revokeObjectURL = () => {};
mock.timers.enable({ apis: ['setTimeout'] });

const { mergeLadder, learnerCurriculum, rungRequirements } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const M = await import('../src/roadmap/model.js');

const rd = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const practice = rd('practice.json');
const merged = mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice);
const cur = learnerCurriculum(merged.curriculum, practice);
const idx = L.indexCurriculum(cur, rd('evidence.json').layers);

let B;
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sim-')), 'sim.cjs');
  await esbuild.build({
    entryPoints: [fileURLToPath(new URL('./lib/gates-entry.jsx', import.meta.url))], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'stubs', setup(b) {
      b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' }));
      b.onResolve({ filter: /^\.\/sync$/ }, () => ({ path: 'sync-stub', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useSync = () => ({ state: "off" });', loader: 'js' }));
    } }],
  });
  B = createRequire(import.meta.url)(out).views;
});

// A small seeded generator (mulberry32): the same seed gives the same learner on every machine.
function prng(seed) {
  let a = seed >>> 0;
  const next = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next, int: (n) => Math.floor(next() * n), pick: (list) => list[Math.floor(next() * list.length)], chance: (p) => next() < p };
}

const PILLARS = ['SF', 'PM', 'AI', 'EV', 'GV'];
const STEPS = 300;
const HALF = 150;
let runNo = 0;

// The structural slice a unit tick must never touch.
const untouchedByUnits = (p) => JSON.stringify({ topics: p.topics, projects: p.projects, challenges: p.challenges, resources: p.resources, sessions: p.sessions, focus: p.focus, comps: Object.fromEntries(Object.entries(p.comps).map(([id, e]) => [id, { exercise: Boolean(e.exercise), criteria: e.criteria || {}, evidence: e.evidence || '', validatedBy: e.validatedBy || '', learned: Boolean(e.learned), notes: e.notes || '' }]).filter(([, e]) => e.exercise || e.learned || e.evidence || e.validatedBy || e.notes || Object.keys(e.criteria).length)) });

// What the Learn step needs, from the raw learn lines (START and PRACTISE, and an old unpositioned core line counts as START).
const needUnits = (c) => new Set(c.learn.filter((l) => (l.position ?? (l.tier === 'core' ? 'START' : null)) === 'START' || (l.position ?? null) === 'PRACTISE').map((l) => (l.section ? `${l.res}#${l.section}` : l.res)));

async function runSim(seed, { render = false } = {}) {
  storage.clear(); exported = null;
  const X = await import(`../src/roadmap/store.js?sim-${seed}-${++runNo}`);
  X.initStore(cur);
  const rnd = prng(seed);
  const initial = JSON.parse(JSON.stringify(X.getProgress()));
  const log = [];
  let filterPillars = [];
  let sessionNo = 0;
  const P = () => X.getProgress();
  const now = () => '2026-12-16T00:00:00.000Z';

  // The ways the screens write progress (CompetencyDetail edit, markDemonstrated, review, SessionLog, focus), through the real update().
  const locked = (id) => Boolean(L.lockReason(idx, P(), id));
  const edit = (id, fn) => X.update((d) => {
    const was = structuredClone(d);
    d.comps[id] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false, ...d.comps[id] };
    fn(d.comps[id], d);
    d.comps[id].updated = now();
    d.comps[id].status = L.statusAfterEdit(idx, was, d, id);
  });
  const tick = (unit, on) => X.update((d) => { L.tickUnit(idx, d, unit, on); });
  const firstOpenUnit = (c) => M.learnUnitsOf(c).find((u) => !M.unitDoneFor(P(), u.unit, idx.resById.get(u.res)));
  const demonstrate = (id) => {
    const entry = P().comps[id] || {};
    const steps = L.stepsOf(idx, P(), id);
    const why = L.blockReason(idx, { ...P(), comps: { ...P().comps, [id]: { ...entry, exercise: steps.done[1] } } }, id, 'demonstrated');
    if (why) return `refused: ${why}`;
    X.update((d) => { d.comps[id] = { ...d.comps[id], status: 'demonstrated', updated: now() }; d.focus = d.focus.filter((x) => x !== id); });
    return 'done';
  };
  const validate = (id) => {
    if (locked(id) || !L.stepsOf(idx, P(), id).done[4]) return 'refused';
    X.update((d) => { d.comps[id].validatedBy = 'Reviewer'; d.comps[id].status = 'validated'; });
    return 'done';
  };
  const compIds = idx.competencies.map((c) => c.id);

  // One action. Returns { name, kind, ... } where kind says which invariant family applies.
  function step(i) {
    const nu = T.nextUp(idx, P());
    const follow = rnd.chance(0.7) && (nu.primary || nu.group.length);
    if (follow) {
      const id = nu.primary ? nu.primary.id : rnd.pick(nu.group).id;
      const c = idx.byId.get(id);
      const a = L.nextAction(idx, P(), id);
      if (a.step === 0) { const u = firstOpenUnit(c); if (u) { tick(u.unit, true); return { name: `follow:unit ${id} ${u.unit}`, kind: 'unit', unit: u.unit }; } }
      if (a.step === 1) { edit(id, (e) => { e.exercise = true; }); return { name: `follow:exercise ${id}`, kind: 'edit', id }; }
      if (a.step === 2) { const t = c.criteria.find((x) => !P().comps[id]?.criteria?.[L.textKey(x)]); edit(id, (e) => { e.criteria[L.textKey(t)] = true; }); return { name: `follow:criterion ${id}`, kind: 'edit', id }; }
      if (a.step === 3) { edit(id, (e) => { e.evidence = `https://example.test/${id}/${i}`; }); return { name: `follow:evidence ${id}`, kind: 'edit', id }; }
      if (a.step === 4) return { name: `follow:demonstrate ${id} ${demonstrate(id)}`, kind: 'edit', id };
    }
    const id = rnd.pick(compIds);
    const c = idx.byId.get(id);
    const n = rnd.int(12);
    if (n === 0 || n === 1) { const us = M.learnUnitsOf(c); if (us.length) { const u = rnd.pick(us); tick(u.unit, true); return { name: `detour:unit ${id} ${u.unit}`, kind: 'unit', unit: u.unit }; } }
    if (n === 2) { const ticked = Object.keys(P().units); if (ticked.length) { const u = rnd.pick(ticked); tick(u, false); return { name: `detour:untick ${u}`, kind: 'unit', unit: u }; } }
    if (n === 3) {
      const extra = c.learn.filter((l) => ['DEEPEN', 'REFERENCE'].includes(l.position)).map((l) => (l.section ? `${l.res}#${l.section}` : l.res)).filter((u) => !needUnits(c).has(u));
      if (extra.length) {
        const before = { locked: compIds.filter((x) => locked(x)).join(), next: JSON.stringify(T.nextUp(idx, P()).ready) };
        const u = rnd.pick(extra); tick(u, true);
        return { name: `detour:deepen-or-reference ${id} ${u}`, kind: 'unit', unit: u, deepen: before };
      }
    }
    if (n === 4) { if (!locked(id)) { edit(id, (e) => { e.exercise = !e.exercise; }); return { name: `detour:exercise ${id}`, kind: 'edit', id }; } return { name: `detour:exercise ${id} blocked (locked)`, kind: 'edit', id }; }
    if (n === 5) { const t = rnd.pick(c.criteria); if (!locked(id)) { edit(id, (e) => { const k = L.textKey(t); if (e.criteria[k]) delete e.criteria[k]; else e.criteria[k] = true; }); return { name: `detour:criterion ${id}`, kind: 'edit', id }; } return { name: `detour:criterion ${id} blocked (locked)`, kind: 'edit', id }; }
    if (n === 6) { edit(id, (e) => { e.evidence = rnd.chance(0.2) ? '' : `https://example.test/${id}/d${i}`; }); return { name: `detour:evidence ${id}`, kind: 'edit', id }; }
    if (n === 7) return { name: `detour:demonstrate ${id} ${demonstrate(id)}`, kind: 'edit', id };
    if (n === 8) { const done = compIds.filter((x) => P().comps[x]?.status === 'demonstrated'); const v = done.length ? rnd.pick(done) : id; return { name: `detour:validate ${v} ${validate(v)}`, kind: 'edit', id: v }; }
    if (n === 9) { sessionNo += 1; X.update((d) => { d.sessions = [...d.sessions, { id: `s${sessionNo}`, date: '2026-12-15', minutes: 5 * (1 + rnd.int(12)), note: '', ref: id }]; if (d.comps[id] && d.comps[id].status === 'not-started') d.comps[id].status = 'in-progress'; if (!d.comps[id]) d.comps[id] = { status: 'in-progress', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false }; }); return { name: `detour:session ${id}`, kind: 'edit', id }; }
    if (n === 10) { X.update((d) => { d.focus = d.focus.includes(id) ? d.focus.filter((x) => x !== id) : [...d.focus, id].slice(-3); }); return { name: `detour:focus ${id}`, kind: 'edit', id }; }
    filterPillars = rnd.chance(0.3) ? [] : [rnd.pick(['SF', 'PM', 'AI', 'EV', 'GV'])];
    return { name: `detour:pillar-filter ${filterPillars.join(',') || 'all'}`, kind: 'filter' };
  }

  const fail = (i, action, msg) => {
    throw new Error(`${msg}\n--- reproduce: seed ${seed}, step ${i + 1} of ${STEPS}, last action: ${action?.name}\n--- initial state: ${JSON.stringify(initial)}\n--- action log:\n${log.map((l, n) => `${n + 1}. ${l}`).join('\n')}`);
  };

  const FUNNEL = L.FUNNEL_STEPS.length;
  let prevMeaning = null;
  const invariants = (i, action, before) => {
    const p = P();
    const ind = independent(idx, p);
    const want = ind.demonstratedCount();
    const ok = (cond, msg) => { if (!cond) fail(i, action, msg); };
    // 1. Every Demonstrated figure agrees: header, pillar cards, funnel and tile, matrix, ladder, and the independent count.
    const header = L.pillarProgress(idx, p).demonstrated;
    const byPillar = PILLARS.reduce((n, pl) => n + L.pillarProgress(idx, p, pl).demonstrated, 0); // the Map's pillar cards and the sidebar rows
    const funnel = L.stepFunnel(idx, p).map((x) => x.count);
    const matrix = T.layerMatrix(idx, p);
    const byMatrixPillar = PILLARS.reduce((n, pl) => n + T.layerMatrix(idx, p, pl).grand.demonstrated, 0);
    ok(header === want, `header ${header} != independent ${want}`);
    ok(byPillar === want, `pillar cards sum ${byPillar} != ${want}`);
    ok(funnel[4] === want, `funnel/tile Demonstrated ${funnel[4]} != ${want}`);
    ok(matrix.grand.demonstrated === want && byMatrixPillar === want, `matrix ${matrix.grand.demonstrated} (by pillar ${byMatrixPillar}) != ${want}`);
    ok(matrix.grand.total === idx.competencies.length, 'matrix total is every competency');
    for (const rung of merged.ladder.rungs) {
      const reqs = rungRequirements(idx.competencies, rung).map((x) => x.c.id);
      const mine = reqs.filter((id) => ind.demonstrated(id)).length;
      ok(T.targetRungProgress(idx, p, rung).demonstrated === mine, `ladder rung ${rung.id}: ${T.targetRungProgress(idx, p, rung).demonstrated} != ${mine}`);
    }
    // 2. The funnel is non-increasing; Validated is inside Demonstrated.
    for (let k = 1; k < FUNNEL; k += 1) ok(funnel[k] <= funnel[k - 1], `funnel rises at stage ${k}: ${funnel.join(',')}`);
    ok(funnel[5] <= funnel[4] && funnel[5] === ind.validatedCount(), `validated ${funnel[5]} vs demonstrated ${funnel[4]} (independent validated ${ind.validatedCount()})`);
    // 3. A locked competency is never Demonstrated, and the app and the independent rule agree on every competency.
    for (const id of compIds) {
      ok(L.isLocked(idx, p, id) === ind.locked(id), `${id}: locked ${L.isLocked(idx, p, id)} vs independent ${ind.locked(id)}`);
      ok(L.effectivelyDemonstrated(idx, p, id) === ind.demonstrated(id), `${id}: demonstrated ${L.effectivelyDemonstrated(idx, p, id)} vs independent ${ind.demonstrated(id)}`);
      if (ind.locked(id)) ok(!L.effectivelyDemonstrated(idx, p, id), `${id} is locked but counts as Demonstrated`);
    }
    // 4. Learn is START and PRACTISE only: Deepen and Reference never count for it, and a status never sits above the work.
    for (const c of idx.competencies) {
      const st = L.stepsOf(idx, p, c.id);
      ok(st.learnTotal === needUnits(c).size, `${c.id}: Learn needs ${st.learnTotal} units, the raw START and PRACTISE lines give ${needUnits(c).size}`);
    }
    // 5. Next up: the first ready (unlocked, not done) item under the sequence and the prerequisite rules, computed independently.
    const nu = T.nextUp(idx, p); const exp = ind.nextUp();
    ok((nu.primary?.id ?? null) === exp.primary, `Next up primary ${nu.primary?.id} != independent ${exp.primary}`);
    ok(JSON.stringify(nu.group.map((g) => g.id).sort()) === JSON.stringify(exp.group), `Next up group ${nu.group.map((g) => g.id)} != independent ${exp.group}`);
    if (nu.primary) ok(ind.ready(nu.primary.id), 'Next up offered something that is not ready');
    // 6. A unit tick changes only units and the Learn-derived status (never above resources-done, never anything else).
    if (action.kind === 'unit') {
      ok(untouchedByUnits(before.p) === untouchedByUnits(p), `a unit tick changed more than units: ${action.name}`);
      for (const id of Object.keys(p.comps)) {
        const was = rankOf(before.p.comps[id]?.status); const now = rankOf(p.comps[id].status);
        ok(now <= Math.max(was, rankOf('resources-done')), `${id}: a unit tick raised ${before.p.comps[id]?.status || 'not-started'} to ${p.comps[id].status}`);
      }
      if (action.deepen) {
        ok(compIds.filter((x) => locked(x)).join() === action.deepen.locked, 'ticking a Deepen or Reference unit changed what is locked');
        ok(JSON.stringify(T.nextUp(idx, p).ready) === action.deepen.next, 'ticking a Deepen or Reference unit changed what is ready');
      }
    }
    if (action.kind === 'filter') {
      const items = T.pathItems(idx, { pillars: filterPillars }).map((x) => x.id);
      const order = new Map(idx.seq.list.map((x, n) => [x.id, n]));
      ok(items.every((id, n) => n === 0 || order.get(id) > order.get(items[n - 1])), 'a pillar filter changed the relative order');
      ok(JSON.stringify(T.nextUp(idx, p)) === JSON.stringify(before.nu), 'a pillar filter changed Next up');
    }
    return want;
  };

  const snapshot = () => ({ p: structuredClone(P()), nu: T.nextUp(idx, P()) });
  let demoMax = 0;
  for (let i = 0; i < STEPS; i += 1) {
    const before = snapshot();
    let action;
    try { action = step(i); } catch (e) { log.push(`(crashed in step ${i + 1})`); throw new Error(`${e.message}\n--- seed ${seed}, step ${i + 1}\n--- action log:\n${log.join('\n')}`); }
    log.push(action.name);
    demoMax = Math.max(demoMax, invariants(i, action, before));
    if (i + 1 === HALF) {
      // Export, import the file straight back, and compare what the learner recorded (not the raw JSON: stamps differ).
      const was = meaningful(P()); const nuWas = JSON.stringify(T.nextUp(idx, P())); const fWas = JSON.stringify(L.stepFunnel(idx, P()));
      X.exportProgress();
      const { next } = X.inspectSynced(JSON.parse(exported));
      X.applyBackup(next);
      log.push('export + import of the backup');
      const act = { name: 'export + import', kind: 'roundtrip' };
      invariants(i, act, snapshot());
      if (meaningful(P()) !== was) fail(i, act, 'the export/import round trip changed meaningful progress');
      if (JSON.stringify(T.nextUp(idx, P())) !== nuWas || JSON.stringify(L.stepFunnel(idx, P())) !== fWas) fail(i, act, 'the round trip changed Next up or the funnel');
    }
    if (render && i % 100 === 0) {
      // The real screens, now and then: the figures in the markup are the model's figures.
      const ctx = { idx, ladder: merged.ladder, progress: P(), openItem() {}, go() {}, filters: { q: '', pillars: [], priority: '', target: '', state: '', phase: '' }, setFilters() {}, openSearch() {} };
      const html = B.today(ctx);
      const want = L.pillarProgress(idx, P()).demonstrated;
      const tile = html.match(/<section[^>]*aria-label="Demonstrated"[^>]*>(.*?)<\/section>/);
      if (!tile || !new RegExp(`>${want}<`).test(tile[1])) fail(i, action, `the Demonstrated tile does not read ${want}`);
      const cells = [...html.matchAll(/aria-label="[^"]*phase \d+: (\d+) of \d+ demonstrated/g)].reduce((n, m) => n + Number(m[1]), 0);
      if (cells !== want) fail(i, action, `the matrix cells sum to ${cells}, not ${want}`);
      const funnelNums = [...html.matchAll(/<span class="fCount">(\d+)<\/span>/g)].map((m) => Number(m[1]));
      if (funnelNums[4] !== want) fail(i, action, `the funnel bar reads ${funnelNums[4]}, not ${want}`);
    }
  }
  return { demoMax, log, final: P() };
}

async function simCheck(seed) {
  const a = await runSim(seed, { render: seed === 20261216 });
  assert.ok(a.demoMax >= 3, `the learner got somewhere: ${a.demoMax} competencies Demonstrated`);
  assert.ok(a.log.some((l) => l.startsWith('detour:')) && a.log.some((l) => l.startsWith('follow:')), 'a mix of following Next up and detours');
  assert.equal(a.log.filter((l) => l.startsWith('export')).length, 1, 'one export and import halfway');
  assert.equal(a.log.length, STEPS + 1);
  const b = await runSim(seed);
  assert.deepEqual(b.log, a.log, 'the same seed gives the same action log');
  assert.equal(meaningful(b.final), meaningful(a.final), 'and the same final progress');
}
test('SIM-20261216 300 seeded learner actions over the real store (with real renders every 100 steps): every invariant holds after every action, and the run is reproducible', () => simCheck(20261216));
test('SIM-7 300 seeded learner actions, second seed: every invariant holds after every action', () => simCheck(7));
test('SIM-424242 300 seeded learner actions, third seed: every invariant holds after every action', () => simCheck(424242));
