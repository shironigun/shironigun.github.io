// Checks the /roadmap curriculum before every build: one source of truth, no broken links in it.
// The curriculum is generated from private working files; this guards the published copy.
import fs from 'node:fs';
import { mergeLadder, ladderErrors } from '../src/roadmap/ladder.js';
import { sequenceErrors } from './roadmap-sequence.mjs';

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
// Project links (his rule, 11 Dec 2026): required first (prereqs), helps to prepare (recommended) and
// demonstrated by the project (competencies) are kept apart, and "demonstrated" reads the same from both sides.
for (const p of cur.projects) {
  for (const id of p.recommended) {
    if (p.prereqs.includes(id)) errors.push(`${p.id}: ${id} is both required and recommended`);
    if ((node(id)?.phase ?? 0) > p.phase) errors.push(`${p.id}: recommends ${id}, which comes later`);
  }
  for (const id of p.competencies) {
    if ((comp.get(id)?.phase ?? 0) > p.phase) errors.push(`${p.id}: claims to demonstrate ${id}, which comes later`);
    if (comp.has(id) && !(comp.get(id).projects || []).includes(p.id)) errors.push(`${id}: does not list ${p.id}, which demonstrates it`);
  }
}
for (const c of cur.competencies) for (const pid of c.projects || []) if (proj.has(pid) && !proj.get(pid).competencies.includes(c.id)) errors.push(`${c.id}: lists ${pid}, which does not claim it`);
for (const path of cur.paths) if (!res.has(path.resource)) errors.push(`path ${path.id}: resource missing`);

// Content rules that earlier audits kept catching by eye.
const ID = /\b(SF|PM|AI|EV|GV|LD)-\d\d\b/g;
const HOLDOUTS = new Set(['AI-03', 'AI-04', 'AI-08']); // the three skills he deliberately practises without an agent
const used = new Set(cur.paths.map((p) => p.resource));
const TOPIC_TYPES = new Set(['concept', 'skill', 'tool', 'practice', 'framework', 'law', 'standard']);
const walk = (c, nodes) => {
  const titles = new Set();
  for (const n of nodes || []) {
    if (titles.has(n.t)) errors.push(`${c.id}: topic "${n.t}" appears twice at the same level`);
    // Every topic needs an id, a title and a known type: search and the map label topics by type.
    if (!n.id || !n.t) errors.push(`${c.id}: a topic has no ${n.id ? 'title' : 'id'} (${n.id || n.t})`);
    if (!TOPIC_TYPES.has(n.type)) errors.push(`${c.id}: topic "${n.t}" has ${n.type ? `an unknown type "${n.type}"` : 'no type'}`);
    titles.add(n.t);
    const ids = (n.res || []).map((x) => (typeof x === 'string' ? x : x.id));
    for (const id of ids) { used.add(id); if (!res.has(id)) errors.push(`${c.id}: topic "${n.t}" links missing resource ${id}`); }
    if (new Set(ids).size < ids.length) errors.push(`${c.id}: topic "${n.t}" lists a resource twice`);
    walk(c, n.kids);
  }
};
for (const c of cur.competencies) {
  for (const l of c.learn) { used.add(l.res); if (l.free) used.add(l.free); }
  walk(c, c.tree);
  const keys = Object.keys(c.levels || {}).map(Number);
  if (keys.some((k) => k < c.phase)) errors.push(`${c.id}: asks for a level in phase ${Math.min(...keys)}, before its own phase ${c.phase}`);
  const top = Math.max(0, ...Object.values(c.levels || {}));
  if (c.levels && top !== c.target) errors.push(`${c.id}: highest level ${top} does not match target ${c.target}`);
  for (const id of c.recommended || []) if (comp.get(id)?.phase > c.phase) errors.push(`${c.id}: recommends ${id}, which comes later`);
  for (const id of c.recommended || []) if (c.prereqs.includes(id)) errors.push(`${c.id}: ${id} is both a prerequisite and recommended`);
  const tierCount = c.learn.reduce((a, l) => ({ ...a, [l.tier]: (a[l.tier] || 0) + 1 }), {});
  if (tierCount.core !== 1) errors.push(`${c.id}: Learn needs exactly one core resource, has ${tierCount.core || 0}`);
  for (const [t, max] of Object.entries({ recommended: 2, optional: 3, visual: 3, reference: 6 })) if ((tierCount[t] || 0) > max) errors.push(`${c.id}: ${tierCount[t]} ${t} resources in Learn (max ${max})`);
  if (new Set(c.learn.map((l) => l.res)).size < c.learn.length) errors.push(`${c.id}: a resource is listed twice in Learn`);
  const text = JSON.stringify({ ...c, id: undefined, prereqs: undefined, recommended: undefined, related: undefined, tree: undefined });
  for (const id of new Set(text.match(ID) || [])) if (!comp.has(id)) errors.push(`${c.id}: text mentions ${id}, which does not exist (merged or renamed?)`);
  if (!HOLDOUTS.has(c.id) && /without (AI|an agent)/i.test(text)) errors.push(`${c.id}: says "without AI"; only ${[...HOLDOUTS].join(', ')} are hand-written holdouts`);
}
for (const id of new Set(JSON.stringify([cur.projects, ladder.rungs, cur.phases]).match(ID) || [])) if (!comp.has(id)) errors.push(`projects, rungs or phases mention ${id}, which does not exist`);
const shown = JSON.stringify([ladder.rungs, cur.projects]);
for (const r of cur.resources) if (!used.has(r.id) && !shown.includes(`"${r.id}"`)) errors.push(`${r.id}: resource is not used anywhere`);
// The roadmap is for any PM in any industry (his call, 10 Dec 2026): no wording tied to one company or industry, and no personal "For you" notes.
const TIED = /dealer|dealership|rooftop|\bVINs?\b|\bBDC\b|\bDMS\b|service advisor/i;
for (const x of [...cur.competencies, ...cur.projects]) {
  const { forYou, ...rest } = x;
  if (forYou) errors.push(`${x.id}: has a personal "For you" note`);
  const m = JSON.stringify(rest).match(TIED);
  if (m) errors.push(`${x.id}: says "${m[0]}"; use the generic customer-support example`);
}
for (const r of cur.resources) { const m = `${r.why || ''} ${r.gaps || ''} ${r.note || ''}`.match(TIED); if (m) errors.push(`${r.id}: resource text says "${m[0]}"`); }
// The portfolio's copy rules (no product name, no "SaaS") do not apply here: the roadmap is a separate learning tool (his call, 10 Dec 2026).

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

// Sequence: no competency uses a gateway concept (Python, SQL, embeddings, RAG, agents, MCP, observability)
// before a competency that teaches it is in its chain. See scripts/roadmap-sequence.mjs.
errors.push(...sequenceErrors(cur.competencies));

if (errors.length) {
  console.error(`✗ roadmap curriculum has ${errors.length} problem(s):\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log(`✓ roadmap curriculum v${cur.meta.version}: ${comp.size} competencies, ${res.size} resources, ${proj.size} projects, ${ladder.rungs.length} ladder rungs, no broken references or cycles`);
