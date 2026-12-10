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

export function mergeLadder(cur, lad, ov) {
  const comps = lad.competencies.map((c) => ({ ...c, leadership: true }));
  const patched = applyOverrides(cur, ov);
  // Topic chips always mirror the tree's top level, so a removed, renamed or merged topic can never linger as a chip.
  const all = remapMerged([...patched.competencies, ...comps], patched.merged, ['prereqs', 'recommended', 'related'])
    .map((c) => (c.tree?.length ? { ...c, topics: c.tree.map((t) => t.t) } : c));
  const hours = cur.meta.hours + all.reduce((a, c) => a + c.hours, 0) - cur.competencies.reduce((a, c) => a + c.hours, 0)
    + patched.projects.reduce((a, p) => a + (p.hours || 0), 0) - (cur.projects || []).reduce((a, p) => a + (p.hours || 0), 0);
  const curriculum = {
    ...cur,
    meta: { ...patched.meta, hours, months: monthsFor(hours, patched.meta.hoursPerWeek) || patched.meta.months },
    pillars: patched.pillars,
    phases: (cur.phases || []).map((ph) => {
      const h = all.filter((c) => c.phase === ph.id).reduce((a, c) => a + c.hours, 0) + patched.projects.filter((x) => x.phase === ph.id).reduce((a, x) => a + (x.hours || 0), 0);
      return { ...ph, ...(ov?.phases?.[ph.id]?.set || {}), hours: h, months: monthsFor(h, patched.meta.hoursPerWeek) || ph.months };
    }),
    paths: (cur.paths || []).filter((x) => !(ov?.retiredPaths || []).includes(x.id)), // retiredPaths: course choosers no longer offered
    projects: patched.projects,
    competencies: all,
    resources: [...cur.resources, ...lad.resources, ...(ov?.resources || [])].map((r) => (ov?.resourcePatch?.[r.id] ? { ...r, ...ov.resourcePatch[r.id] } : r)).filter((r) => !r.retired), // retired: dropped from a generated layer
    rungIds: lad.rungs.map((r) => r.id),
    overrideErrors: patched.errors,
    merged: { ...(cur.merged || {}), ...patched.merged }, // cur.merged: redirects already folded into the curriculum
  };
  return { curriculum, ladder: withMatrix(lad) };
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
