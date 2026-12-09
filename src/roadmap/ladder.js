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
        const i = n[field].findIndex((v) => (typeof v === 'string' ? v : v.res || v.t || v.id) === key);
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
        const next = extra ? { ...t, res: [...(t.res || []), ...extra] } : t;
        return next.kids ? { ...next, kids: walk(next.kids) } : next;
      });
      n.tree = walk(n.tree || []);
      for (const k of Object.keys(o.treeRes)) if (!found.has(k)) errors.push(`overrides ${x.id}: topic "${k}" not found`);
    }
    return n;
  });
}

export function applyOverrides(cur, ov) {
  const errors = [];
  const competencies = patchItems([...cur.competencies, ...(ov?.newCompetencies || [])], ov?.competencies, 'competency', errors);
  const projects = patchItems(cur.projects || [], ov?.projects, 'project', errors);
  const pillars = patchItems(cur.pillars || [], ov?.pillars, 'pillar', errors);
  return { competencies, projects, pillars, meta: { ...cur.meta, ...(ov?.meta?.set || {}) }, errors };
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
  const all = [...patched.competencies, ...comps];
  const hours = cur.meta.hours + all.reduce((a, c) => a + c.hours, 0) - cur.competencies.reduce((a, c) => a + c.hours, 0)
    + patched.projects.reduce((a, p) => a + (p.hours || 0), 0) - (cur.projects || []).reduce((a, p) => a + (p.hours || 0), 0);
  const curriculum = {
    ...cur,
    meta: { ...patched.meta, hours, months: monthsFor(hours, patched.meta.hoursPerWeek) || patched.meta.months },
    pillars: patched.pillars,
    phases: (cur.phases || []).map((ph) => {
      const h = all.filter((c) => c.phase === ph.id).reduce((a, c) => a + c.hours, 0) + patched.projects.filter((x) => x.phase === ph.id).reduce((a, x) => a + (x.hours || 0), 0);
      return { ...ph, hours: h, months: monthsFor(h, patched.meta.hoursPerWeek) || ph.months };
    }),
    projects: patched.projects,
    competencies: all,
    resources: [...cur.resources, ...lad.resources, ...(ov?.resources || [])].map((r) => (ov?.resourcePatch?.[r.id] ? { ...r, ...ov.resourcePatch[r.id] } : r)),
    rungIds: lad.rungs.map((r) => r.id),
    overrideErrors: patched.errors,
  };
  return { curriculum, ladder: lad };
}

// Required level (0 = not needed) of competency c at a rung. Never above the roadmap target:
// what the roadmap teaches is the ceiling, and leadership competencies count only where a rung names them.
export function requiredLevel(rung, c) {
  const L = rung.learn;
  const named = L.set?.[c.id];
  if (named !== undefined) return Math.min(named, c.target);
  if (c.leadership) return 0;
  if (L.all) return c.target;
  let lvl = 0;
  if (c.phase <= L.upToPhase) lvl = Math.min(c.target, L.cap);
  else if (L.phaseCap?.[c.phase] !== undefined) lvl = Math.min(c.target, L.phaseCap[c.phase]);
  const pc = L.pillarCap?.[c.pillar];
  if (pc !== undefined) lvl = Math.min(lvl, pc);
  return lvl;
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
    for (const [id, lvl] of Object.entries(r.learn.set || {})) {
      const c = cur.competencies.find((x) => x.id === id);
      if (!c) errors.push(`ladder ${r.id}: competency ${id} does not exist`);
      else if (lvl > c.target) errors.push(`ladder ${r.id}: ${id} asks L${lvl} above its target L${c.target}`);
    }
  }
  for (const c of cur.competencies) if (!lad.rungs.some((r) => requiredLevel(r, c) > 0)) errors.push(`ladder: ${c.id} is not required at any rung`);
  if (!ids.size) errors.push('ladder: empty curriculum');
  return errors;
}

// The rung below: the previous number on the same track, or on the shared spine.
export function prevRung(ladder, rung) {
  return ladder.rungs.find((r) => r.n === rung.n - 1 && (r.track === rung.track || r.track === 'spine')) || null;
}
