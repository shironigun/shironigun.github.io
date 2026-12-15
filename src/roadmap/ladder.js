// The career ladder: rungs from Associate PM to VP, and the rule that turns each rung's
// learn spec into a required level per competency. Pure functions, shared with the build check.

// Hand-edited patches to generated data (overrides.json). Each text replacement must still find its
// original, so a regenerated curriculum that drifted is caught by the build check.
function patchItems(items, patches, label, errors) {
  const ids = new Set(items.map((x) => x.id));
  for (const id of Object.keys(patches || {})) if (!ids.has(id)) errors.push(`overrides: ${label} ${id} does not exist`);
  return items.map((x) => {
    const o = patches?.[x.id];
    if (!o) return x;
    const n = { ...x, ...(o.set || {}), overridden: true };
    for (const [field, pairs] of Object.entries(o.replace || {})) {
      const isText = typeof n[field] === 'string';
      if (!isText) n[field] = [...n[field]];
      for (const [from, to] of pairs) {
        if (isText) {
          if (!n[field].includes(from)) errors.push(`overrides ${x.id}: ${field} text not found: "${from.slice(0, 60)}"`);
          else n[field] = n[field].replace(from, to);
        } else {
          const i = n[field].indexOf(from);
          if (i < 0) errors.push(`overrides ${x.id}: ${field} text not found: "${from.slice(0, 60)}"`);
          else if (to === null) n[field].splice(i, 1);
          else n[field][i] = to;
        }
      }
    }
    const lp = { ...(o.learnPatch || {}) };
    for (const [r, use] of Object.entries(o.learnUse || {})) lp[r] = { ...(lp[r] || {}), use };
    if (Object.keys(lp).length) {
      for (const r of Object.keys(lp)) if (!n.learn.some((l) => l.res === r)) errors.push(`overrides ${x.id}: learn ${r} not found`);
      n.learn = n.learn.map((l) => (lp[l.res] ? { ...l, ...lp[l.res] } : l));
    }
    for (const [field, list] of Object.entries(o.remove || {})) {
      for (const key of list) {
        const i = n[field].findIndex((v) => (typeof v === 'string' ? v : typeof v.res === 'string' ? v.res : v.t || v.id) === key);
        if (i < 0) errors.push(`overrides ${x.id}: ${field} entry to remove not found: "${key}"`);
        else n[field] = n[field].filter((_, j) => j !== i);
      }
    }
    for (const [field, add] of Object.entries(o.add || {})) n[field] = typeof n[field] === 'string' ? [n[field], ...add].join(' ') : [...(n[field] || []), ...add];
    if (o.treeRes) {
      // Attach resources to a topic anywhere in the tree, found by its title.
      const found = new Set();
      const walk = (nodes) => nodes.map((t) => {
        const extra = o.treeRes[t.t];
        if (extra) found.add(t.t);
        const has = (id) => (t.res || []).some((r) => (r.id ?? r) === id);
        const next = extra ? { ...t, res: [...(t.res || []), ...extra.filter((x) => !has(x.id))] } : t;
        return next.kids ? { ...next, kids: walk(next.kids) } : next;
      });
      n.tree = walk(n.tree || []);
      for (const k of Object.keys(o.treeRes)) if (!found.has(k)) errors.push(`overrides ${x.id}: topic "${k}" not found`);
    }
    if (o.treeEdit) {
      // Edit topics anywhere in the tree, found by title: drop, rename (the id stays, so progress is kept),
      // change type, drop resources, rewrite a resource's note on that topic (resNote), remove a resource listed twice (dedupe), or add child topics (kids, or kidsFirst to put them first).
      const found = new Set();
      const walk = (nodes) => nodes.flatMap((t) => {
        const e = o.treeEdit[t.t];
        if (e) found.add(t.t);
        if (e?.drop) return [];
        const next = { ...t };
        if (e?.rename) next.t = e.rename;
        if (e?.type) next.type = e.type;
        if (e?.dropRes) next.res = (next.res || []).filter((r) => !e.dropRes.includes(r.id ?? r));
        if (e?.resNote) next.res = (next.res || []).map((r) => (typeof r === 'object' && e.resNote[r.id] !== undefined ? { ...r, s: e.resNote[r.id] } : r));
        if (e?.dedupe) next.res = (next.res || []).filter((r, i, a) => a.findIndex((q) => (q.id ?? q) === (r.id ?? r)) === i);
        if (e?.kidsFirst) next.kids = [...e.kidsFirst, ...(next.kids || [])];
        if (e?.kids) next.kids = [...(next.kids || []), ...e.kids];
        if (next.kids) next.kids = walk(next.kids);
        return [next];
      });
      n.tree = walk(n.tree || []);
      for (const k of Object.keys(o.treeEdit)) if (!found.has(k)) errors.push(`overrides ${x.id}: topic "${k}" to edit not found`);
    }
    return n;
  });
}

export function applyOverrides(cur, ov) {
  const errors = [];
  const competencies = patchItems([...cur.competencies, ...(ov?.newCompetencies || [])], ov?.competencies, 'competency', errors);
  // Merged competencies: removed, their topic trees moved into the competency that absorbs them,
  // and every reference to them pointed there instead (see remapMerged). An entry is either the
  // target id or { to, fold: { movedTopic: targetTopic } }; a folded topic nests under the target's
  // topic of that name instead of becoming another top-level topic.
  const spec = ov?.mergeInto || {};
  const merged = Object.fromEntries(Object.entries(spec).map(([from, v]) => [from, typeof v === 'string' ? v : v.to]));
  for (const [from, to] of Object.entries(merged)) {
    const src = competencies.find((c) => c.id === from);
    const dst = competencies.find((c) => c.id === to);
    if (!src) errors.push(`overrides: merged competency ${from} does not exist`);
    if (!dst) errors.push(`overrides: ${from} merges into missing ${to}`);
    for (const [a, b] of Object.entries(spec[from]?.fold || {})) {
      if (src && !(src.tree || []).some((t) => t.t === a)) errors.push(`overrides: ${from} has no topic "${a}" to fold`);
      if (dst && ![...(dst.tree || []), ...(src?.tree || [])].some((t) => t.t === b)) errors.push(`overrides: no topic "${b}" to fold ${from} "${a}" into`);
    }
  }
  const kept = competencies.filter((c) => !merged[c.id]).map((c) => {
    const moved = competencies.filter((m) => merged[m.id] === c.id);
    if (!moved.length) return c;
    // Only topics from the moved competencies fold; the target's own topics stay where they are.
    const incoming = moved.flatMap((m) => (m.tree || []).map((t) => ({ t, to: spec[m.id]?.fold?.[t.t] })));
    const nested = incoming.filter((x) => x.to);
    const tree = [...(c.tree || []), ...incoming.filter((x) => !x.to).map((x) => x.t)].map((t) => {
      const under = nested.filter((n) => n.to === t.t).map((n) => n.t);
      if (!under.length) return t;
      // A folded topic gives up its own node: its children and resources join the target's, so the same idea is never listed twice.
      // A folded topic with no children of its own stays as one child. Children with the same title merge.
      const byId = (list) => list.filter((r, i, a) => a.findIndex((x) => (x.id || x) === (r.id || r)) === i);
      const kids = [];
      for (const k of [...(t.kids || []), ...under.flatMap((u) => (u.kids?.length ? u.kids : u.t === t.t ? [] : [u]))]) {
        const twin = kids.find((x) => x.t === k.t);
        if (!twin) { kids.push(k); continue; }
        const merged = { ...twin, kids: [...(twin.kids || []), ...(k.kids || [])], res: byId([...(twin.res || []), ...(k.res || [])]) };
        kids[kids.indexOf(twin)] = merged;
      }
      const res = byId([...(t.res || []), ...under.filter((u) => u.kids?.length || u.t === t.t).flatMap((u) => u.res || [])]);
      return { ...t, kids, ...(res.length ? { res } : {}) };
    });
    return { ...c, tree, topics: [...(c.topics || []), ...moved.flatMap((m) => m.topics || [])] };
  });
  competencies.splice(0, competencies.length, ...kept);
  const projects = patchItems(cur.projects || [], ov?.projects, 'project', errors);
  const pillars = patchItems(cur.pillars || [], ov?.pillars, 'pillar', errors);
  return { competencies, projects: remapMerged(projects, merged, ['competencies', 'prereqs', 'recommended']), pillars, meta: { ...cur.meta, ...(ov?.meta?.set || {}) }, merged, errors };
}

export function remapMerged(items, merged, fields) {
  if (!Object.keys(merged).length) return items;
  return items.map((x) => {
    const n = { ...x };
    for (const f of fields) if (Array.isArray(x[f])) n[f] = [...new Set(x[f].map((id) => merged[id] || id))].filter((id) => id !== x.id);
    return n;
  });
}

// "13-20" hours a week, about 4.33 weeks a month.
function monthsFor(hours, perWeek) {
  const [lo, hi] = String(perWeek).match(/\d+/g)?.map(Number) || [];
  if (!lo || !hi) return null;
  return `${Math.floor(hours / (hi * 52 / 12))}-${Math.round(hours / (lo * 52 / 12))}`;
}

// Mini-projects and challenges (practice.json, hand-edited) join the merged curriculum after the overrides have run,
// so an override can never target one. Mini-projects become projects of kind 'mini' and are appended after the
// major ones (P1-P5 keep their place); each is listed in the `projects` of exactly the competencies it credits.
// M2 is a reserved id (a rejected candidate) and is never merged.
const RESERVED_PRACTICE_IDS = { M2: 'M2 is reserved (rejected candidate)' };
function mergePractice(practice, majors, competencies) {
  const errors = [];
  const minis = [];
  for (const m of practice?.miniProjects || []) {
    if (RESERVED_PRACTICE_IDS[m?.id]) { errors.push(`practice: ${RESERVED_PRACTICE_IDS[m.id]}`); continue; }
    minis.push({ ...m, kind: 'mini' });
  }
  const credited = (c) => minis.filter((m) => Array.isArray(m.competencies) && m.competencies.includes(c.id)).map((m) => m.id);
  return {
    projects: [...majors.map((p) => ({ ...p, kind: 'major' })), ...minis],
    competencies: competencies.map((c) => {
      const add = credited(c).filter((id) => !(c.projects || []).includes(id));
      return add.length ? { ...c, projects: [...(c.projects || []), ...add] } : c;
    }),
    challenges: practice?.challenges || [],
    errors,
  };
}

// The release switch (practice.json "live"). mergeLadder always merges the full practice content, so the build
// check and the tests validate all of it. Every learner-facing screen reads the curriculum through this one
// function (src/roadmap/data.js): while practice is not live it removes the mini-projects, the challenges, their
// ids in the competencies' project lists, every dependency on them, and their hours (headline and phases).
// Setting "live": true in practice.json is the only switch; the full merge is then returned unchanged.
export function learnerCurriculum(full, practice) {
  if (practice?.live === true) return full;
  const hidden = new Set(full.projects.filter((p) => p.kind === 'mini').map((p) => p.id));
  const dropHours = (pred) => full.projects.filter((p) => p.kind === 'mini' && pred(p)).reduce((a, p) => a + (p.hours || 0), 0);
  const without = (ids) => (Array.isArray(ids) ? ids.filter((id) => !hidden.has(id)) : ids);
  const clean = (x) => {
    const n = { ...x };
    for (const k of ['prereqs', 'recommended', 'related', 'projects']) if (k in n) n[k] = without(n[k]);
    return n;
  };
  const perWeek = full.meta.hoursPerWeek;
  const hours = full.meta.hours - dropHours(() => true);
  return {
    ...full,
    meta: { ...full.meta, hours, months: monthsFor(hours, perWeek) || full.meta.months },
    phases: full.phases.map((ph) => {
      const h = ph.hours - dropHours((p) => p.phase === ph.id);
      return h === ph.hours ? ph : { ...ph, hours: h, months: monthsFor(h, perWeek) || ph.months };
    }),
    projects: full.projects.filter((p) => !hidden.has(p.id)).map(clean),
    challenges: [],
    competencies: full.competencies.map(clean),
  };
}

export function mergeLadder(cur, lad, ov, practice = {}) {
  const comps = lad.competencies.map((c) => ({ ...c, leadership: true }));
  const patched = applyOverrides(cur, ov);
  // Topic chips always mirror the tree's top level, so a removed, renamed or merged topic can never linger as a chip.
  const merged = remapMerged([...patched.competencies, ...comps], patched.merged, ['prereqs', 'recommended', 'related'])
    .map((c) => (c.tree?.length ? { ...c, topics: c.tree.map((t) => t.t) } : c));
  const { projects, competencies: all, challenges, errors: practiceMergeErrors } = mergePractice(practice, patched.projects, merged);
  // The headline is derived from the merged items, never from the generated file's typed meta.hours (which is
  // diagnostic only, see hourTerms): the application total is the sum of every competency and project, and the
  // six phases add up to it.
  const hours = all.reduce((a, c) => a + c.hours, 0) + projects.reduce((a, p) => a + (p.hours || 0), 0);
  const curriculum = {
    ...cur,
    meta: { ...patched.meta, hours, months: monthsFor(hours, patched.meta.hoursPerWeek) || patched.meta.months },
    pillars: patched.pillars,
    phases: (cur.phases || []).map((ph) => {
      const h = all.filter((c) => c.phase === ph.id).reduce((a, c) => a + c.hours, 0) + projects.filter((x) => x.phase === ph.id).reduce((a, x) => a + (x.hours || 0), 0);
      return { ...ph, ...(ov?.phases?.[ph.id]?.set || {}), hours: h, months: monthsFor(h, patched.meta.hoursPerWeek) || ph.months };
    }),
    paths: (cur.paths || []).filter((x) => !(ov?.retiredPaths || []).includes(x.id)), // retiredPaths: course choosers no longer offered
    projects,
    challenges,
    practiceMergeErrors,
    competencies: all,
    resources: [...cur.resources, ...lad.resources, ...(ov?.resources || [])].map((r) => (ov?.resourcePatch?.[r.id] ? { ...r, ...ov.resourcePatch[r.id] } : r)).filter((r) => !r.retired), // retired: dropped from a generated layer
    rungIds: lad.rungs.map((r) => r.id),
    overrideErrors: patched.errors,
    merged: { ...(cur.merged || {}), ...patched.merged }, // cur.merged: redirects already folded into the curriculum
  };
  return { curriculum, ladder: withMatrix(lad) };
}

// ─── The practice content contract (Plan A, Task 3) ───────────────────────────────────────────────────────────
// Checked by scripts/roadmap-check.mjs on the merged curriculum. Every rule yields one error per offending item
// (per field, id or rule), and a rule that cannot be judged because a field is malformed stays quiet, so one
// bad value gives exactly one error.
export const SIMULATION_EVIDENCE_LABEL = 'Self-study controlled simulation. It shows operational reasoning, incident handling and release discipline against faults you did not choose. It is not an independently proctored blind test, and not evidence of operating a production AI product with real users.';
export const CHALLENGE_LABEL = "Self-study, honour system. The reference answers are in this site's public source. The app shows them only after you submit, but it does not protect them.";

const MINI_FIELDS = {
  id: 'text', name: 'text', summary: 'text', phase: 'phase', hours: 'hours', prereqs: 'ids', recommended: 'ids', competencies: 'ids+', deliverables: 'texts+', criteria: 'texts+', independence: 'text',
  simulation: 'bool?', evidenceLabel: 'string?', kitUrl: 'url?',
};
const MINI_OPTIONAL = new Set(['simulation', 'evidenceLabel', 'kitUrl']);
const CHALLENGE_FIELDS = {
  id: 'text', type: 'text', title: 'text', phase: 'phase', bestAfter: 'ids+', minutes: 'minutes', domain: 'text', format: 'format', objective: 'text', brief: 'text', rubric: 'rubric', materials: 'file', reference: 'file', honourSystem: 'bool',
};
const FILE_NAME = /^[a-z0-9][a-z0-9.-]*\.json$/;
// What each mini-project's prerequisite closure must look like (Plan A, PV-2).
const CLOSURE_RULES = { M1: { noProjects: true }, M3: { require: ['P2'], forbid: ['P3', 'P4'] } };

function fieldProblem(kind, v) {
  const isStr = (x) => typeof x === 'string' && x.trim() !== '';
  switch (kind) {
    case 'text': return isStr(v) ? null : 'must be a non-empty string';
    case 'string?': return typeof v === 'string' ? null : 'must be a string';
    case 'bool?': return typeof v === 'boolean' ? null : 'must be true or false';
    case 'bool': return typeof v === 'boolean' ? null : 'must be true or false';
    case 'url?': return typeof v === 'string' && (v === '' || /^https:\/\//.test(v)) ? null : 'must be empty or start with https://';
    case 'phase': return Number.isInteger(v) && v >= 1 && v <= 6 ? null : 'must be an integer from 1 to 6';
    case 'hours': return Number.isInteger(v) && v >= 1 && v <= 60 ? null : 'must be an integer from 1 to 60';
    case 'minutes': return Number.isInteger(v) && v >= 20 && v <= 60 ? null : 'must be an integer from 20 to 60';
    case 'format': return v === 'text' || v === 'qa10' ? null : 'must be "text" or "qa10"';
    case 'file': return typeof v === 'string' && FILE_NAME.test(v) ? null : 'must be a file name ending in .json';
    case 'ids': return Array.isArray(v) && v.every(isStr) ? null : 'must be a list of strings';
    case 'ids+': case 'texts+': return Array.isArray(v) && v.length > 0 && v.every(isStr) ? null : 'must be a list of at least one string';
    case 'rubric': {
      if (!Array.isArray(v) || !v.length) return 'must be a list of at least one { key, label, weight }';
      if (!v.every((r) => r && typeof r === 'object' && !Array.isArray(r) && isStr(r.key) && isStr(r.label) && Number.isInteger(r.weight) && r.weight > 0 && Object.keys(r).length === 3)) return 'must hold only { key, label, weight } entries with a positive integer weight';
      if (new Set(v.map((r) => r.key)).size !== v.length) return 'must have unique keys';
      return null;
    }
    default: return null;
  }
}

export function practiceErrors(cur, base) {
  const errors = [];
  // A hand-edited null or non-object entry is reported and skipped, never read.
  const objects = (list, label) => (list || []).filter((x, i) => (x && typeof x === 'object' && !Array.isArray(x)) || (errors.push(`practice: ${label} entry ${i} is not an object`), false));
  const projects = objects(cur.projects, 'project');
  const challenges = objects(cur.challenges, 'challenge');
  const minis = projects.filter((p) => p.kind === 'mini');
  const comp = new Map(cur.competencies.map((c) => [c.id, c]));
  const proj = new Map(projects.map((p) => [p.id, p]));
  const node = (id) => comp.get(id) || proj.get(id);
  const phaseIds = new Set((cur.phases || []).map((p) => String(p.id)));
  const resIds = new Set((cur.resources || []).map((r) => r.id));
  const practiceIds = new Set([...minis, ...challenges].map((x) => x.id));

  // Fields and their types (PV-13, PV-14, PV-12 for the type enum).
  const checkFields = (x, spec, label) => {
    const ok = {};
    for (const [k, kind] of Object.entries(spec)) {
      const optional = MINI_OPTIONAL.has(k) && label === 'mini';
      if (x[k] === undefined) { if (!optional) { errors.push(`practice ${x.id}: missing ${k}`); ok[k] = false; } continue; }
      const problem = fieldProblem(kind, x[k]);
      if (problem) { errors.push(`practice ${x.id}: ${k} ${problem}`); ok[k] = false; } else ok[k] = true;
    }
    for (const k of Object.keys(x)) if (!(k in spec) && !(label === 'mini' && k === 'kind')) errors.push(`practice ${x.id}: unknown field ${k}`);
    return ok;
  };

  // Ids (PV-1, PV-15): unique within practice and against competencies, majors, phases and resources.
  const seen = new Set();
  const duplicated = new Set(); // ids already reported as duplicates are not reported again as prerequisites
  for (const x of [...minis, ...challenges]) {
    const mini = x.kind === 'mini';
    const dup = seen.has(x.id) ? 'duplicate id within practice'
      : comp.has(x.id) ? 'duplicates a competency id'
        : projects.some((p) => p.id === x.id && p.kind !== 'mini') ? 'duplicates a project id'
          : phaseIds.has(String(x.id)) ? 'duplicates a phase id'
            : resIds.has(x.id) ? 'duplicates a resource id' : null;
    if (dup) { errors.push(`practice ${x.id}: ${dup}`); duplicated.add(x.id); }
    else if (mini && x.id === 'M2') errors.push(`practice M2: ${RESERVED_PRACTICE_IDS.M2}`);
    else if (mini && !/^M(1|3)$/.test(x.id)) errors.push(`practice ${x.id}: mini-project ids must be M1 or M3`);
    else if (!mini && !/^CH[1-9]\d*$/.test(String(x.id))) errors.push(`practice ${x.id}: challenge ids must look like CH1`);
    seen.add(x.id);
  }

  // Mini-projects.
  for (const m of minis) {
    const ok = checkFields(m, MINI_FIELDS, 'mini');
    for (const k of ['prereqs', 'recommended']) if (ok[k]) for (const id of m[k]) if (!node(id) && !practiceIds.has(id)) errors.push(`practice ${m.id}: ${k} ${id} does not exist`);
    if (ok.competencies) for (const id of m.competencies) if (!comp.has(id)) errors.push(`practice ${m.id}: competencies ${id} does not exist`);
    if (m.simulation === true && ok.evidenceLabel !== false && m.evidenceLabel !== SIMULATION_EVIDENCE_LABEL) errors.push(`practice ${m.id}: a simulation needs the verbatim evidence label`);
    // Closure (PV-2): the mini-project's prerequisites, and theirs, recursively.
    if (ok.prereqs && ok.phase) {
      const closure = new Set();
      const walk = (id) => { if (closure.has(id)) return; closure.add(id); for (const p of node(id)?.prereqs || []) walk(p); };
      m.prereqs.forEach((id) => { if (node(id)) walk(id); });
      const late = [...closure].filter((id) => (node(id)?.phase ?? 0) > m.phase);
      if (late.length) errors.push(`practice ${m.id}: prerequisite closure reaches past phase ${m.phase}: ${late.join(', ')}`);
      const rule = CLOSURE_RULES[m.id];
      if (rule?.noProjects) { const ps = [...closure].filter((id) => proj.has(id)); if (ps.length) errors.push(`practice ${m.id}: prerequisite closure contains a project: ${ps.join(', ')}`); }
      for (const id of rule?.require || []) if (!closure.has(id)) errors.push(`practice ${m.id}: prerequisite closure must contain ${id}`);
      const bad = (rule?.forbid || []).filter((id) => closure.has(id));
      if (bad.length) errors.push(`practice ${m.id}: prerequisite closure must not contain ${bad.join(', ')}`);
    }
  }

  // Challenges.
  for (const c of challenges) {
    const ok = checkFields(c, CHALLENGE_FIELDS, 'challenge');
    if (ok.type && !['diagnostic', 'defence'].includes(c.type)) errors.push(`practice ${c.id}: type must be "diagnostic" or "defence"`);
    if (c.type === 'defence' && ok.domain && c.domain !== 'own') errors.push(`practice ${c.id}: a defence challenge must have domain "own"`);
    if (c.type === 'defence' && ok.format && c.format !== 'qa10') errors.push(`practice ${c.id}: a defence challenge must have format "qa10"`);
    if (ok.honourSystem && c.honourSystem !== true) errors.push(`practice ${c.id}: honourSystem must be true`);
    if (ok.rubric && c.rubric.reduce((a, r) => a + r.weight, 0) !== 100) errors.push(`practice ${c.id}: rubric weights must add up to 100, they add up to ${c.rubric.reduce((a, r) => a + r.weight, 0)}`);
    if (ok.bestAfter) for (const id of c.bestAfter) if (!node(id)) errors.push(`practice ${c.id}: bestAfter ${id} does not exist`);
  }

  // No practice id is a prerequisite of anything (PV-5).
  for (const x of [...cur.competencies, ...projects]) {
    for (const p of x.prereqs || []) if (practiceIds.has(p) && !duplicated.has(p)) errors.push(`practice ${p} is a prerequisite of ${x.id}; practice items are never prerequisites`);
  }

  // The practice merge only appends (PV-17), checked against the merge without practice.
  if (base) {
    const baseComp = new Map(base.competencies.map((c) => [c.id, c]));
    if (baseComp.size !== cur.competencies.length) errors.push('practice merge: the competencies differ from the merge without practice');
    for (const c of cur.competencies) {
      const b = baseComp.get(c.id);
      if (!b) { errors.push(`practice merge: ${c.id} is not in the merge without practice`); continue; }
      const { projects, ...rest } = c;
      const { projects: baseProjects, ...baseRest } = b;
      if (JSON.stringify(rest) !== JSON.stringify(baseRest)) { errors.push(`practice merge: ${c.id} changed beyond its project list`); continue; }
      const was = baseProjects || [];
      const expected = [...was, ...minis.filter((m) => Array.isArray(m.competencies) && m.competencies.includes(c.id) && !was.includes(m.id)).map((m) => m.id)];
      if (JSON.stringify(projects || []) !== JSON.stringify(expected)) errors.push(`practice merge: ${c.id} projects ${JSON.stringify(projects || [])} are not its previous list plus the mini-projects that credit it`);
    }
    const majors = projects.filter((p) => p.kind !== 'mini');
    if (JSON.stringify(majors) !== JSON.stringify(base.projects)) errors.push('practice merge: the major projects differ from the merge without practice');
  }
  return errors;
}

// The shape of practice.json itself: kind is set by the merge, never written in the file.
export function practiceFileErrors(practice) {
  const errors = [];
  if (!practice || typeof practice !== 'object' || Array.isArray(practice)) return ['practice.json must be an object'];
  for (const k of Object.keys(practice)) if (!['live', 'miniProjects', 'challenges'].includes(k)) errors.push(`practice.json: unknown key ${k}`);
  if (typeof practice.live !== 'boolean') errors.push('practice.json: live is required and must be true or false');
  for (const k of ['miniProjects', 'challenges']) if (!Array.isArray(practice[k])) errors.push(`practice.json: ${k} must be a list`);
  for (const k of ['miniProjects', 'challenges']) (Array.isArray(practice[k]) ? practice[k] : []).forEach((m, i) => { if (!m || typeof m !== 'object' || Array.isArray(m)) errors.push(`practice.json: ${k} entry ${i} is not an object`); });
  for (const m of Array.isArray(practice.miniProjects) ? practice.miniProjects : []) if (m && typeof m === 'object' && 'kind' in m) errors.push(`practice ${m.id}: kind is set by the merge, remove it from practice.json`);
  return errors;
}

// The hour accounting, in one place (Plan A, "Hour accounting"). The application total is computed directly from
// the merged items (mergedAppHours); the terms below are a reconciliation that must agree with it, phase by phase:
//   mergedAppHours = rawContentHours + ladderCompetencyHours + practiceProjectHours
//                  + overrideAddedHours - overrideRemovedHours + overrideDeltaHours
// rawMetaHours (the generated file's typed meta.hours) is diagnostic only: it is never part of the total.
// `rawCur`, `lad`, `ov`, `practice` are the four inputs of mergeLadder and `merged` is its curriculum.
export function hourTerms(rawCur, lad, ov, practice, merged) {
  const PHASES = [1, 2, 3, 4, 5, 6];
  const zero = () => Object.fromEntries(PHASES.map((p) => [p, 0]));
  const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);
  const rawComp = new Map(rawCur.competencies.map((c) => [c.id, c]));
  const rawProj = new Map((rawCur.projects || []).map((p) => [p.id, p]));
  const added = ov?.newCompetencies || [];
  const mergedAway = Object.keys(ov?.mergeInto || {});
  const compSet = (id) => ov?.competencies?.[id]?.set || {};
  const projSet = (id) => ov?.projects?.[id]?.set || {};
  const at = { raw: zero(), ladder: zero(), practice: zero(), added: zero(), removed: zero(), delta: zero(), movedIn: zero(), movedOut: zero() };
  const bump = (bucket, phase, h) => { if (bucket[phase] !== undefined) bucket[phase] += h; };

  for (const c of rawCur.competencies) bump(at.raw, c.phase, c.hours);
  for (const p of rawCur.projects || []) bump(at.raw, p.phase, p.hours || 0);
  for (const c of lad.competencies) bump(at.ladder, c.phase, c.hours);
  const minis = (practice?.miniProjects || []).filter((m) => !RESERVED_PRACTICE_IDS[m?.id]);
  for (const m of minis) bump(at.practice, m.phase, m.hours || 0);
  for (const c of added) {
    const s = compSet(c.id);
    bump(at.added, s.phase ?? c.phase, s.hours ?? c.hours);
  }
  for (const id of mergedAway) {
    const c = rawComp.get(id);
    if (c) { bump(at.removed, c.phase, c.hours); continue; }
    const n = added.find((x) => x.id === id);
    if (n) bump(at.removed, compSet(id).phase ?? n.phase, compSet(id).hours ?? n.hours);
  }
  // A changed item's delta lands in its own phase; a phase move carries its final hours from the old phase to the new one.
  const change = (item, set) => {
    const finalHours = set.hours ?? item.hours;
    if (set.hours !== undefined) bump(at.delta, item.phase, set.hours - item.hours);
    if (set.phase !== undefined && set.phase !== item.phase) { bump(at.movedOut, item.phase, finalHours); bump(at.movedIn, set.phase, finalHours); }
  };
  for (const c of rawCur.competencies) if (!mergedAway.includes(c.id)) change(c, compSet(c.id));
  for (const p of rawCur.projects || []) change({ ...p, hours: p.hours || 0 }, projSet(p.id));

  const total = (bucket) => sum(PHASES, (p) => bucket[p]);
  const t = {
    rawCompetencyHours: sum(rawCur.competencies, (c) => c.hours),
    rawProjectHours: sum(rawCur.projects || [], (p) => p.hours || 0),
    ladderCompetencyHours: total(at.ladder),
    practiceProjectHours: total(at.practice),
    overrideAddedHours: total(at.added),
    overrideRemovedHours: total(at.removed),
    overrideDeltaHours: total(at.delta),
    rawMetaHours: { ...rawCur.meta, ...(ov?.meta?.set || {}) }.hours,
  };
  t.rawContentHours = t.rawCompetencyHours + t.rawProjectHours;
  t.mergedAppHours = sum(merged.competencies, (c) => c.hours) + sum(merged.projects, (p) => p.hours || 0);
  t.reconciledHours = t.rawContentHours + t.ladderCompetencyHours + t.practiceProjectHours + t.overrideAddedHours - t.overrideRemovedHours + t.overrideDeltaHours;
  t.perPhase = Object.fromEntries(PHASES.map((p) => {
    const row = Object.fromEntries(Object.keys(at).map((k) => [k, at[k][p]]));
    row.canonical = sum(merged.competencies.filter((c) => c.phase === p), (c) => c.hours) + sum(merged.projects.filter((x) => x.phase === p), (x) => x.hours || 0);
    row.reconciled = row.raw + row.ladder + row.practice + row.added - row.removed + row.delta + row.movedIn - row.movedOut;
    return [p, row];
  }));
  return t;
}

// Required level (0 = not needed) of competency c at a rung, from the hand-set matrix in ladder.json
// (one row per competency, one column per rung, decided from career-ladder research; see
// docs/research/roadmap-leveling.md). Never above the roadmap target: what the roadmap teaches is the ceiling.
export function requiredLevel(rung, c) {
  return Math.min(rung.levels?.[c.id] ?? 0, c.target);
}

// Spread the matrix onto each rung as rung.levels, so requiredLevel needs only the rung.
function withMatrix(lad) {
  const cols = lad.matrixRungs || [];
  return { ...lad, rungs: lad.rungs.map((r) => ({ ...r, levels: Object.fromEntries(Object.entries(lad.matrix || {}).map(([id, row]) => [id, row[cols.indexOf(r.id)] ?? 0])) })) };
}

export function rungRequirements(competencies, rung) {
  return competencies.map((c) => ({ c, level: requiredLevel(rung, c) })).filter((x) => x.level > 0);
}

// Hours a rung needs, pro rata to the level asked of each competency's target.
export function rungHours(reqs) {
  return Math.round(reqs.reduce((a, { c, level }) => a + c.hours * (level / c.target), 0));
}

// The rungs a competency is required at, lowest first, with the level each asks.
export function rungsFor(ladder, c) {
  return ladder.rungs.map((r) => ({ r, level: requiredLevel(r, c) })).filter((x) => x.level > 0);
}

export const firstRung = (ladder, c) => rungsFor(ladder, c)[0] || null;

// Checks used by scripts/roadmap-check.mjs.
export function ladderErrors(cur, lad) {
  const errors = [];
  const ids = new Set(cur.competencies.map((c) => c.id));
  const tracks = new Set(lad.tracks.map((t) => t.id));
  const seen = new Set();
  for (const r of lad.rungs) {
    if (seen.has(r.id)) errors.push(`ladder: duplicate rung ${r.id}`);
    seen.add(r.id);
    if (!tracks.has(r.track)) errors.push(`ladder ${r.id}: unknown track ${r.track}`);
    for (const k of ['title', 'short', 'owns', 'yoe', 'gate']) if (!r[k]) errors.push(`ladder ${r.id}: missing ${k}`);
    if (!r.show?.length) errors.push(`ladder ${r.id}: no show items`);
    // World Economic Forum skills: every rung lists some, each one in the report table with all three figures.
    if (!r.wef?.skills?.length || !r.wef.text) errors.push(`ladder ${r.id}: no World Economic Forum skills`);
    for (const k of r.wef?.skills || []) {
      const s = lad.meta.wef?.skills?.[k];
      if (!s) errors.push(`ladder ${r.id}: unknown World Economic Forum skill ${k}`);
      else if (![s.core, s.net, s.hard].every(Number.isFinite)) errors.push(`ladder: World Economic Forum skill ${k} is missing a figure`);
    }
  }
  for (const c of cur.competencies) if (!lad.rungs.some((r) => requiredLevel(r, c) > 0)) errors.push(`ladder: ${c.id} is not required at any rung`);
  // The matrix: one row per competency, one column per rung, levels within the target, and no rung
  // asking for a competency without its prerequisites.
  const cols = lad.matrixRungs || [];
  if (cols.join() !== lad.rungs.map((r) => r.id).join()) errors.push('ladder: matrixRungs must list the rungs in order');
  for (const c of cur.competencies) {
    const row = lad.matrix?.[c.id];
    if (!row) { errors.push(`ladder: no matrix row for ${c.id}`); continue; }
    if (row.length !== cols.length) errors.push(`ladder: matrix row ${c.id} has ${row.length} levels, expected ${cols.length}`);
    row.forEach((v, i) => { if (v > c.target) errors.push(`ladder: ${c.id} asks L${v} at ${cols[i]}, above its target L${c.target}`); });
  }
  for (const id of Object.keys(lad.matrix || {})) if (!ids.has(id)) errors.push(`ladder: matrix row for unknown competency ${id}`);
  const byId = new Map(cur.competencies.map((c) => [c.id, c]));
  for (const r of lad.rungs) for (const c of cur.competencies) {
    if (!requiredLevel(r, c)) continue;
    for (const p of c.prereqs || []) if (byId.has(p) && !requiredLevel(r, byId.get(p))) errors.push(`ladder ${r.id}: requires ${c.id} but not its prerequisite ${p}`);
  }
  if (!ids.size) errors.push('ladder: empty curriculum');
  return errors;
}

// The rung below: the previous number on the same track, or on the shared spine.
export function prevRung(ladder, rung) {
  return ladder.rungs.find((r) => r.n === rung.n - 1 && (r.track === rung.track || r.track === 'spine')) || null;
}
