// An independent re-statement of three rules, for the Batch 8b gate tests and the learner simulation. It reads only the raw progress
// (stored statuses), the curriculum's own prerequisite lists and the slots of the shared sequence (idx.seq.slots, the engine's output).
// It never calls logic.js, tabModel.js or the store, so a bug in those cannot hide itself here.
//   satisfied: an item meets what depends on it when its own completion is recorded (a competency at exercise-done or more, a project
//              delivered or validated) and every one of its own prerequisites is satisfied, recursively.
//   locked:    some direct prerequisite is not satisfied.
//   demonstrated: stored status demonstrated or validated, and not locked (a held competency counts for nothing).
//   nextUp:    the first ready slot (not demonstrated, not locked) of the sequence; in an ordered slot the primary is the first ready
//              in-progress item of any ordered ready slot, else the first (the documented resume rule, TAB-NEXT).
const STATUS = ['not-started', 'in-progress', 'resources-done', 'exercise-done', 'demonstrated', 'validated'];
export const rankOf = (s) => Math.max(0, STATUS.indexOf(s));

export function independent(idx, progress) {
  const status = (id) => progress.comps?.[id]?.status || 'not-started';
  const memo = new Map();
  const satisfied = (id) => {
    if (memo.has(id)) return memo.get(id);
    memo.set(id, false); // a cycle never counts
    const proj = idx.projById.has(id);
    const node = idx.byId.get(id) || idx.projById.get(id);
    let ok = false;
    if (node) {
      const own = proj ? ['delivered', 'validated'].includes(progress.projects?.[id]?.status) : rankOf(status(id)) >= 3;
      ok = own && (node.prereqs || []).every(satisfied);
    }
    memo.set(id, ok);
    return ok;
  };
  const locked = (id) => (idx.byId.get(id)?.prereqs || []).some((p) => !satisfied(p));
  const demonstrated = (id) => rankOf(status(id)) >= 4 && !locked(id);
  const validated = (id) => status(id) === 'validated' && !locked(id);
  const all = idx.competencies.map((c) => c.id);
  const ready = (id) => !demonstrated(id) && !locked(id);
  function nextUp() {
    const slots = idx.seq.slots.map((s) => ({ ids: s.ids.filter(ready), ordered: s.ordered })).filter((s) => s.ids.length);
    if (!slots.length) return { primary: null, group: [] };
    const first = slots[0];
    if (!first.ordered) return { primary: null, group: [...first.ids].sort() };
    const resume = slots.find((s) => s.ordered && rankOf(status(s.ids[0])) >= 1);
    return { primary: (resume || first).ids[0], group: [] };
  }
  return { satisfied, locked, demonstrated, validated, ready, nextUp, all, demonstratedCount: () => all.filter(demonstrated).length, validatedCount: () => all.filter(validated).length };
}

// Meaningful progress: what the learner recorded, with the stamps (updated, exported, last export) left out, keys sorted.
export function meaningful(p) {
  const stable = (v) => (Array.isArray(v) ? v.map(stable) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, stable(v[k])])) : v);
  const comps = Object.fromEntries(Object.entries(p.comps || {}).map(([id, e]) => [id, { status: e.status, exercise: Boolean(e.exercise), learned: Boolean(e.learned), criteria: e.criteria || {}, evidence: e.evidence || '', validatedBy: e.validatedBy || '', notes: e.notes || '' }]));
  return JSON.stringify(stable({ comps, projects: p.projects, units: p.units, topics: p.topics, resources: p.resources, sessions: p.sessions, focus: p.focus, ladder: p.ladder, challenges: p.challenges }));
}
