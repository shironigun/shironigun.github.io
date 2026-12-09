// The career ladder: rungs from Associate PM to VP, and the rule that turns each rung's
// learn spec into a required level per competency. Pure functions, shared with the build check.

export function mergeLadder(cur, lad) {
  const comps = lad.competencies.map((c) => ({ ...c, leadership: true }));
  const curriculum = {
    ...cur,
    meta: { ...cur.meta, hours: cur.meta.hours + comps.reduce((a, c) => a + c.hours, 0) },
    competencies: [...cur.competencies, ...comps],
    resources: [...cur.resources, ...lad.resources],
    rungIds: lad.rungs.map((r) => r.id),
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
