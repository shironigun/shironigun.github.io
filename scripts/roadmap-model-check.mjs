// Batch 1 model checks: the typed prerequisite records, the evidence file, the unit-key lock, the resource inventory
// and the spec, against the data. Called by scripts/roadmap-check.mjs (so by `npm run build` and CI); the validators
// themselves are pure functions in src/roadmap/model.js. Every line is `model[V-ID] <file>: <subject>: <problem>. Fix: <action>`.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import Ajv2020 from 'ajv/dist/2020.js'; // build time only: never imported from src/
import { FILES, E, fmtProblem, useIds, vDup, vRef, vUnits, vKeylock, vEq, vPrereq, vCounts, vLayer, vSrc, vDec, vLearn, acknowledgedBenefitErrors, optionalFieldErrors, partition, resourceSets, unitsOf, inventoryErrors, testWiringErrors } from '../src/roadmap/model.js';
import { readSpec, deriveAll, discrepancies, retiredTarget, placedIds, newIds, readPre } from './lib/spec-parse.mjs';
import { build, serialise, lockText } from './roadmap-apply-spec.mjs';

const read = (root, f) => JSON.parse(fs.readFileSync(path.resolve(root, f), 'utf8'));
export const BASELINE = 'scripts/fixtures/spec-baseline.json';
export const TARGET = 'scripts/fixtures/spec-target-partition.json';
export const ACK = 'scripts/fixtures/acknowledged-benefits.json';
const lockFile = 'src/content/roadmap/unit-keys.lock.json';

// The lock as it is on the base branch. Only a lock file the base tree demonstrably lacks is an empty baseline; a missing ref, an
// unreadable tree or file, or invalid JSON is a note (an error in CI, a warning on a laptop). git is injectable for tests.
export function readBaseLock(root, env = process.env, git = (...a) => execFileSync('git', a, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' })) {
  const ref = env.ROADMAP_LOCK_BASE || 'origin/dev';
  const note = (why) => ({ base: null, note: `lock history not checked: ${why}`, ref });
  try { git('rev-parse', '--verify', '--quiet', `${ref}^{commit}`); } catch { return note(`base ref ${ref} is not available`); }
  let listed; try { listed = git('ls-tree', '--name-only', ref, '--', lockFile).trim(); } catch { return note(`the tree of ${ref} could not be read`); }
  if (!listed) return { base: { version: 1, resources: {} }, ref, initial: true }; // the lock is new on this branch
  let text; try { text = git('show', `${ref}:${lockFile}`); } catch { return note(`${lockFile} on ${ref} could not be read`); }
  try { return { base: JSON.parse(text), ref }; } catch { return note(`${lockFile} on ${ref} is not valid JSON`); }
}

// The baseline is a regression guard, not an allowlist: every computed discrepancy must be listed with its source, counting
// method and subject, and every listed one must still be computed.
export function baselineErrors(found, entries) {
  const out = []; const key = (d) => JSON.stringify([d.id, d.source, d.countingMethod, d.subject]);
  const known = new Set(entries.map(key)), now = new Set(found.map(key));
  for (const d of found) if (!known.has(key(d))) out.push(E('V-SPEC', BASELINE, d.id, `new or changed spec discrepancy (${d.countingMethod}: ${d.subject})`, 'explain it in the spec, or add it to the baseline with its status'));
  for (const d of entries) {
    if (!now.has(key(d))) out.push(E('V-SPEC', BASELINE, d.id, 'baseline entry no longer matches a computed discrepancy (stale)', 'update or remove it'));
    if (!['corrected-in-records', 'explained', 'acknowledged', 'unresolved', 'awaiting-owner'].includes(d.status)) out.push(E('V-SPEC', BASELINE, d.id, `invalid status ${d.status}`, 'use corrected-in-records, explained, acknowledged, unresolved or awaiting-owner'));
  }
  return out;
}

export function schemaErrors(root, files) {
  const ajv = new Ajv2020({ strict: true, allErrors: true }); const out = [];
  for (const [data, schema, file] of files) {
    const validate = ajv.compile(read(root, schema));
    if (!validate(data)) for (const e of validate.errors.slice(0, 20)) out.push(E('V-SCHEMA', file, e.instancePath || '(top level)', `${e.message}${e.params?.additionalProperty ? ` "${e.params.additionalProperty}"` : ''}`, `match ${schema}`));
  }
  return out;
}

// The target partition recomputed from the spec files and the data, independent of the committed fixture.
export function targetPartition(spec, cur) {
  const used = useIds(cur);
  const ldLearn = new Set(cur.competencies.filter((c) => c.leadership).flatMap((c) => c.learn.map((l) => l.res)));
  const ids = new Set([...cur.resources.map((r) => r.id), ...newIds(spec), ...retiredTarget(spec)]); // retired ids are no longer in the catalogue after Batch 2
  return { ids, partition: partition(ids, { active: new Set([...placedIds(spec), ...ldLearn]), supplementary: new Set([...used.topic, ...used.project]), retired: retiredTarget(spec) }) };
}

// V-APPLY: the committed curriculum.json and unit-keys.lock.json must equal what the generator builds from the spec, field by field, so one
// edited purpose, a dropped placement, a bad section key, a retired id in a topic or a hand-edited array each fail with its own line.
export function applyErrors(root, raw, lock) {
  const out = []; const want = build(root); const C = 'src/content/roadmap/curriculum.json';
  const bad = (subject, problem) => out.push(E('V-APPLY', C, subject, problem, 'edit the spec or the reviewed inputs, then run node scripts/roadmap-apply-spec.mjs --write'));
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const wr = new Map(want.curriculum.resources.map((r) => [r.id, r])), hr = new Map(raw.resources.map((r) => [r.id, r]));
  for (const id of wr.keys()) if (!hr.has(id)) bad(id, 'resource is missing (a NEW resource, or one the spec keeps)');
  for (const id of hr.keys()) if (!wr.has(id)) bad(id, wr.size && want.spec && retiredTarget(want.spec).has(id) ? 'retired resource is still in the catalogue' : 'resource is not in the generated catalogue');
  for (const [id, w] of wr) { const h = hr.get(id); if (h && !eq(h, w)) bad(id, `resource record differs: ${Object.keys({ ...w, ...h }).filter((k) => !eq(w[k], h[k])).join(', ')}`); }
  const wc = new Map(want.curriculum.competencies.map((c) => [c.id, c]));
  for (const c of raw.competencies) {
    const w = wc.get(c.id); if (!w) { bad(c.id, 'competency is not in the generated curriculum'); continue; }
    if (c.learn.length !== w.learn.length) bad(c.id, `has ${c.learn.length} placements, the spec gives ${w.learn.length}`);
    w.learn.forEach((e, i) => { const h = c.learn[i]; if (!h) return; if (!eq(h, e)) bad(`${c.id}:${e.res}${e.section ? '#' + e.section : ''}`, `placement ${i + 1} differs from the spec in: ${Object.keys({ ...e, ...h }).filter((k) => !eq(e[k], h[k])).join(', ')}`); });
    for (const k of Object.keys({ ...c, ...w })) if (k !== 'learn' && !eq(c[k], w[k])) bad(c.id, `${['prereqs', 'recommended'].includes(k) ? 'array ' : ''}${k} differs from the generated value`);
  }
  for (const id of wc.keys()) if (!raw.competencies.some((c) => c.id === id)) bad(id, 'competency is missing');
  for (const k of Object.keys({ ...raw, ...want.curriculum })) if (!['resources', 'competencies'].includes(k) && !eq(raw[k], want.curriculum[k])) bad(k, 'differs from the generated value');
  if (lock && !eq(lock, want.lock)) out.push(E('V-APPLY', 'src/content/roadmap/unit-keys.lock.json', 'lock', 'differs from the section keys the generator derives', 'run node scripts/roadmap-apply-spec.mjs --write'));
  return out;
}

// Every decision cites a file and line. An owner decision's text must be on that line; a delegated decision must cite a line that exists (its keyword is checked while deriving).
export function sourceRefErrors(root, evidence) {
  const out = [];
  for (const d of evidence.decisions) {
    const m = d.sourceRef.match(/^(.+):(\d+)$/); if (!m) continue;
    const f = path.join(root, m[1]);
    if (!fs.existsSync(f)) out.push(E('V-DEC', FILES.evidence, d.id, `sourceRef file ${m[1]} does not exist`, 'cite the file and line that documents it'));
    else if (d.basis === 'delegated-decision' && !fs.readFileSync(f, 'utf8').split(/\r?\n/)[+m[2] - 1]) out.push(E('V-DEC', FILES.evidence, d.id, `register line ${d.sourceRef} does not exist`, 'cite a real line of decision-register.md'));
    else if (d.basis === 'owner-decision' && !fs.readFileSync(f, 'utf8').split(/\r?\n/)[+m[2] - 1]?.replace(/\*\*|`/g, '').includes(d.decision.slice(0, 40))) out.push(E('V-DEC', FILES.evidence, d.id, `the text at ${d.sourceRef} does not contain the decision`, 'quote the source, never invent'));
  }
  return out;
}

export function runModelChecks({ root = process.cwd(), cur, raw, env = process.env } = {}) {
  const errors = [], info = [];
  const prereq = read(root, env.ROADMAP_PREREQ_FILE || FILES.prereq), evidence = read(root, FILES.evidence), lock = read(root, lockFile);
  const push = (list) => list.forEach((e) => errors.push(fmtProblem(e)));
  push(schemaErrors(root, [[prereq, 'src/content/roadmap/prerequisites.schema.json', FILES.prereq], [evidence, 'src/content/roadmap/evidence.schema.json', FILES.evidence], [lock, 'src/content/roadmap/unit-keys.lock.schema.json', FILES.lock]]));
  push(optionalFieldErrors(cur));
  const ctx = { cur, prereq, evidence, lock };
  push(vDup(ctx)); push(vRef(ctx)); push(vUnits(ctx)); push(vEq(ctx)); push(vPrereq(ctx)); push(vDec(ctx)); push(vLearn(ctx));
  const baseline = read(root, BASELINE); const pinned = baseline.entries.find((x) => x.id === 'D-SRC-UNVERIFIED')?.subject.split(', ');
  push(vSrc({ evidence, pinned }));
  const counts = vCounts(ctx); push(counts.out); counts.info.forEach((l) => info.push(`model[V-COUNTS] ${l}`));
  const layer = vLayer(ctx); push(layer.out); layer.info.forEach((l) => info.push(`model[V-LAYER] ${l}`));

  const lk = readBaseLock(root, env);
  if (lk.note) { if (env.CI === 'true' || env.CI === '1') errors.push(fmtProblem(E('V-KEYLOCK', lockFile, lk.ref, lk.note, 'fetch the base branch (fetch-depth: 0) or set ROADMAP_LOCK_BASE'))); else info.push(`model[V-KEYLOCK] warning: ${lk.note}`); }
  push(vKeylock({ ...ctx, base: lk.base }));
  info.push(`model[V-KEYLOCK] ${Object.keys(lock.resources).length} resources with locked section keys; history ${lk.base ? `checked against ${lk.ref}${lk.initial ? ' (lock new on this branch: empty baseline)' : ''}` : 'not checked'}`);

  // Spec: the committed data must equal what the spec text derives, and every known discrepancy must be listed.
  const spec = readSpec(root); const derived = deriveAll(spec, cur, raw, readPre(root));
  for (const p of derived.problems) errors.push(fmtProblem(E('V-DEC', 'docs/roadmap-plan/batch-2/delegated-decisions.json', 'delegated decisions', p, 'fix the decision list or the register line')));
  push(applyErrors(root, raw, lock));
  push(acknowledgedBenefitErrors({ prereq, fixture: read(root, ACK) }));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const regen = 'node scripts/roadmap-spec-check.mjs --write';
  if (!same(derived.prerequisites, prereq)) errors.push(fmtProblem(E('V-SPEC', FILES.prereq, 'records', 'differ from what the spec files and the competency arrays derive', `review the difference, then run ${regen}`)));
  if (!same(derived.evidence, evidence)) errors.push(fmtProblem(E('V-SPEC', FILES.evidence, 'evidence', 'differs from what the spec files derive', `review the difference, then run ${regen}`)));
  const found = discrepancies(spec, cur, derived.facts);
  push(baselineErrors(found, baseline.entries));
  push(sourceRefErrors(root, evidence));
  info.push(`model[V-SPEC] ${spec.prereq.length} prerequisite lines, ${spec.placements.length} placement lines, ${spec.verdictLines.length} verdict lines (${spec.verdicts.length} ids), ${found.length} known discrepancies (${baseline.entries.filter((d) => d.status === 'unresolved').map((d) => `${d.id} UNRESOLVED`).join(', ') || 'none unresolved'})`);

  // Inventory: current partition from the data, target partition from the spec; the fixture pins the target.
  const now = partition(cur.resources.map((r) => r.id), resourceSets(unitsOf(cur)));
  const tgt = targetPartition(spec, cur);
  const fixture = read(root, TARGET);
  push(inventoryErrors({ targetIds: tgt.ids, target: tgt.partition, fixture, verdicts: spec.verdicts, placed: placedIds(spec), retired: retiredTarget(spec) }));
  const c = (p) => `ACTIVE ${p.ACTIVE.length}, SUPPLEMENTARY ${p.SUPPLEMENTARY.length}, RETIRED ${p.RETIRED.length}, UNREFERENCED ${p.UNREFERENCED.length}`;
  info.push(`model[V-INV] current partition over ${cur.resources.length} catalogue ids: ${c(now)}`);
  info.push(`model[V-INV] spec target partition over ${tgt.ids.size} ids (${cur.resources.length} catalogue + ${retiredTarget(spec).size} retired): ${c(tgt.partition)}`);

  const pkg = read(root, 'package.json').scripts.test; const testFiles = fs.readdirSync(path.join(root, 'scripts')).filter((f) => /^roadmap-.*\.test\.mjs$/.test(f)).map((f) => `scripts/${f}`);
  push(testWiringErrors(pkg, testFiles));
  info.push(`model[V-TESTS] ${testFiles.length} roadmap test files, all in the package.json test script: ${!testWiringErrors(pkg, testFiles).length}`);
  info.push(`model[V-UNITS] ${unitsOf(cur).active.size} active units, ${unitsOf(cur).supplementary.size} supplementary, ${unitsOf(cur).retired.size} retired over ${cur.resources.length} resources`);
  return { errors, info };
}
