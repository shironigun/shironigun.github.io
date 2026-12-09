// Checks the /roadmap curriculum before every build: one source of truth, no broken links in it.
// The curriculum is generated from private working files; this guards the published copy.
import fs from 'node:fs';
import { mergeLadder, ladderErrors } from '../src/roadmap/ladder.js';

// The generated curriculum plus the hand-edited ladder (its leadership competencies and resources) and overrides.
const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const { curriculum: cur, ladder } = mergeLadder(read('src/content/roadmap/curriculum.json'), read('src/content/roadmap/ladder.json'), read('src/content/roadmap/overrides.json'));
const errors = [...cur.overrideErrors, ...ladderErrors(cur, ladder)];
const comp = new Map();
const res = new Map();
const proj = new Map();

for (const c of cur.competencies) { if (comp.has(c.id)) errors.push(`duplicate competency ${c.id}`); comp.set(c.id, c); }
for (const r of cur.resources) { if (res.has(r.id)) errors.push(`duplicate resource ${r.id}`); res.set(r.id, r); }
for (const p of cur.projects) { if (proj.has(p.id)) errors.push(`duplicate project ${p.id}`); proj.set(p.id, p); }
const node = (id) => comp.get(id) || proj.get(id);
const phases = new Set(cur.phases.map((p) => p.id));

for (const c of cur.competencies) {
  if (!phases.has(c.phase)) errors.push(`${c.id}: unknown phase ${c.phase}`);
  for (const k of ['prereqs', 'recommended', 'related']) for (const id of c[k] || []) if (!comp.has(id)) errors.push(`${c.id}: ${k} ${id} does not exist`);
  for (const p of c.prereqs) if (comp.get(p)?.phase > c.phase) errors.push(`${c.id} comes before its prerequisite ${p}`);
  for (const p of c.projects || []) if (!proj.has(p)) errors.push(`${c.id}: project ${p} does not exist`);
  if (!c.criteria?.length) errors.push(`${c.id}: no completion criteria`);
  let core = false;
  for (const l of c.learn) {
    const r = res.get(l.res);
    if (!r) { errors.push(`${c.id}: resource ${l.res} does not exist`); continue; }
    if (l.free && !res.has(l.free)) errors.push(`${c.id}: free alternative ${l.free} does not exist`);
    if (l.tier === 'core') { if (r.cost === 'paid') errors.push(`${c.id}: core resource ${l.res} is paid`); else core = true; }
    if (l.tier === 'visual' && (!r.visual || r.cost !== 'free')) errors.push(`${c.id}: visual ${l.res} must be a free resource marked visual`);
  }
  if (!core) errors.push(`${c.id}: no free or Pro core resource`);
  if (c.learn.filter((l) => l.tier === 'visual').length > 3) errors.push(`${c.id}: more than 3 visual resources`);
}
for (const r of cur.resources) {
  if (!/^https:\/\//.test(r.url)) errors.push(`${r.id}: url must be https`);
  if (/coursera/i.test(r.url)) errors.push(`${r.id}: Coursera is excluded`);
}
for (const p of cur.projects) for (const id of [...p.prereqs, ...p.recommended, ...p.competencies]) if (!node(id)) errors.push(`${p.id}: ${id} does not exist`);
for (const path of cur.paths) if (!res.has(path.resource)) errors.push(`path ${path.id}: resource missing`);

// No cycles through prerequisites or recommendations.
const state = new Map();
const visit = (id, trail) => {
  if (state.get(id) === 1) { errors.push(`cycle: ${[...trail, id].join(' > ')}`); return; }
  if (state.get(id) === 2) return;
  state.set(id, 1);
  const n = node(id);
  for (const p of [...(n?.prereqs || []), ...(n?.recommended || [])]) visit(p, [...trail, id]);
  state.set(id, 2);
};
[...comp.keys(), ...proj.keys()].forEach((id) => visit(id, []));

if (errors.length) {
  console.error(`✗ roadmap curriculum has ${errors.length} problem(s):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ roadmap curriculum v${cur.meta.version}: ${comp.size} competencies, ${res.size} resources, ${proj.size} projects, ${ladder.rungs.length} ladder rungs, no broken references or cycles`);
