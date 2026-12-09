// Pure functions over the curriculum and the learner's progress. No React, no storage:
// everything here is easy to test and to reason about.

export const STATUS_ORDER = ['not-started', 'in-progress', 'resources-done', 'exercise-done', 'demonstrated', 'validated'];
export const rank = (status) => Math.max(0, STATUS_ORDER.indexOf(status));

// A prerequisite counts as met once its practical exercise is done. Finishing the
// reading alone does not unlock what depends on it.
export const MEETS_PREREQ = rank('exercise-done');

// Share of the way to the target that each status represents, for progress bars.
const WEIGHT = { 'not-started': 0, 'in-progress': 0.1, 'resources-done': 0.3, 'exercise-done': 0.6, demonstrated: 0.9, validated: 1 };
export const weight = (status) => WEIGHT[status] ?? 0;

export const PROJECT_STATUSES = ['not-started', 'in-progress', 'delivered', 'validated'];

// Stable key for a criterion or deliverable, so checks survive reordering and
// only reset when the wording itself changes.
export function textKey(text) {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

export function indexCurriculum(cur) {
  const byId = new Map(cur.competencies.map((c) => [c.id, c]));
  const resById = new Map(cur.resources.map((r) => [r.id, r]));
  const projById = new Map(cur.projects.map((p) => [p.id, p]));
  const dependents = new Map(cur.competencies.map((c) => [c.id, []]));
  for (const c of cur.competencies) for (const p of c.prereqs) dependents.get(p)?.push(c.id);
  const usedBy = new Map(cur.resources.map((r) => [r.id, []]));
  for (const c of cur.competencies) for (const l of c.learn) {
    usedBy.get(l.res)?.push({ id: c.id, tier: l.tier, use: l.use });
    if (l.free) usedBy.get(l.free)?.push({ id: c.id, tier: 'alternative', use: `Free alternative for ${l.res}` });
  }
  const projectsOf = new Map(cur.competencies.map((c) => [c.id, []]));
  for (const p of cur.projects) for (const id of p.competencies) projectsOf.get(id)?.push(p.id);
  for (const c of cur.competencies) for (const p of c.projects || []) {
    const list = projectsOf.get(c.id);
    if (!list.includes(p)) list.push(p);
  }
  for (const list of projectsOf.values()) list.sort();
  // Topic trees: every node gets its competency, parent, depth and the resources that teach it
  // (its own, or inherited from the nearest ancestor). resTopics is the reverse index.
  const topicById = new Map();
  const resTopics = new Map(cur.resources.map((r) => [r.id, []]));
  for (const c of cur.competencies) {
    const tree = c.tree?.length ? c.tree : (c.topics || []).map((t) => ({ t, type: 'concept', id: `${c.id}/${t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}` }));
    c.treeResolved = tree;
    const walk = (list, depth, parent, inherited) => {
      for (const n of list) {
        const res = n.res?.length ? n.res : inherited;
        topicById.set(n.id, { ...n, comp: c.id, depth, parent, resolvedRes: res, own: Boolean(n.res?.length) });
        for (const r of n.res || []) { const l = resTopics.get(r.id); if (l && !l.includes(n.id)) l.push(n.id); }
        if (n.kids?.length) walk(n.kids, depth + 1, n.id, res);
      }
    };
    walk(tree, 1, null, c.learn.filter((l) => l.tier === 'core').map((l) => ({ id: l.res, s: l.use })));
  }
  return { ...cur, byId, resById, projById, dependents, usedBy, projectsOf, topicById, resTopics };
}

export const statusOf = (progress, id) => progress.comps[id]?.status || 'not-started';
export const projectStatusOf = (progress, id) => progress.projects[id]?.status || 'not-started';

const met = (progress, id, idx) => (idx.projById.has(id)
  ? PROJECT_STATUSES.indexOf(projectStatusOf(progress, id)) >= 2
  : rank(statusOf(progress, id)) >= MEETS_PREREQ);

export function missingPrereqs(idx, progress, id) {
  const node = idx.byId.get(id) || idx.projById.get(id);
  return (node?.prereqs || []).filter((p) => !met(progress, p, idx));
}

export function stateOf(idx, progress, id) {
  const s = statusOf(progress, id);
  if (rank(s) >= rank('demonstrated')) return 'done';
  if (rank(s) >= rank('in-progress')) return 'active';
  return missingPrereqs(idx, progress, id).length ? 'locked' : 'available';
}

export function criteriaState(progress, comp) {
  const checks = progress.comps[comp.id]?.criteria || {};
  const done = comp.criteria.filter((t) => checks[textKey(t)]).length;
  return { done, total: comp.criteria.length, all: done === comp.criteria.length };
}

// Rules that keep progress honest. Returns a reason string when a status may not be set.
export function blockReason(idx, progress, id, next) {
  const comp = idx.byId.get(id);
  const entry = progress.comps[id] || {};
  if (rank(next) >= rank('demonstrated')) {
    if (!entry.exercise && rank(entry.status) < rank('exercise-done') && next === 'demonstrated') return 'Complete the practical exercise first.';
    if (!criteriaState(progress, comp).all) return 'Tick every completion criterion first.';
    if (!entry.evidence?.trim()) return 'Add a link or note pointing to your evidence first.';
  }
  if (next === 'validated') {
    if (rank(entry.status) < rank('demonstrated')) return 'Reach Demonstrated first.';
    if (!entry.validatedBy?.trim()) return 'Name who reviewed it first.';
  }
  return null;
}

export function pillarProgress(idx, progress, pillar) {
  const list = idx.competencies.filter((c) => !pillar || c.pillar === pillar);
  const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0]));
  let score = 0;
  for (const c of list) {
    const s = statusOf(progress, c.id);
    counts[s] += 1;
    score += weight(s);
  }
  const demonstrated = counts.demonstrated + counts.validated;
  return { total: list.length, counts, demonstrated, pct: list.length ? score / list.length : 0 };
}

// What to work on next: unlocked, not yet demonstrated; in progress first, then earliest phase,
// then essentials, then whatever unlocks the most.
export function recommendations(idx, progress, limit = 5) {
  const score = (c) => {
    const s = statusOf(progress, c.id);
    return [
      rank(s) >= rank('in-progress') ? 0 : 1,
      c.phase,
      { E: 0, I: 1, S: 2 }[c.priority],
      -(idx.dependents.get(c.id)?.length || 0),
    ];
  };
  return idx.competencies
    .filter((c) => rank(statusOf(progress, c.id)) < rank('demonstrated') && !missingPrereqs(idx, progress, c.id).length)
    .map((c) => ({ c, k: score(c) }))
    .sort((a, b) => a.k.reduce((acc, v, i) => acc || v - b.k[i], 0))
    .slice(0, limit)
    .map((x) => x.c);
}

export function currentPhase(idx, progress) {
  for (const ph of idx.phases) {
    const essentials = idx.competencies.filter((c) => c.phase === ph.id && c.priority === 'E');
    if (essentials.some((c) => rank(statusOf(progress, c.id)) < rank('demonstrated'))) return ph.id;
  }
  return idx.phases.at(-1).id;
}

export function matches(idx, c, q) {
  if (!q) return true;
  const hay = [c.id, c.title, c.group, c.summary, ...c.outcomes, ...c.learn.map((l) => idx.resById.get(l.res)?.title || '')].join(' ').toLowerCase();
  return q.toLowerCase().split(/\s+/).filter(Boolean).every((w) => hay.includes(w));
}

// ─── Steps: Learn, Exercise, Criteria, Evidence, Demonstrated ───
// Derived from what the learner ticked, so the tracker never disagrees with the facts.
export const STEP_NAMES = ['Learn', 'Exercise', 'Criteria', 'Evidence', 'Demonstrated'];

export function stepsOf(idx, progress, id) {
  const c = idx.byId.get(id);
  const e = progress.comps[id] || {};
  const core = c.learn.filter((l) => l.tier === 'core');
  const coreDone = core.filter((l) => progress.resources[l.res]).length;
  const learn = Boolean(e.learned) || (core.length > 0 && coreDone === core.length) || rank(e.status) >= rank('resources-done');
  const exercise = Boolean(e.exercise) || rank(e.status) >= rank('exercise-done');
  const crit = criteriaState(progress, c);
  const evidence = Boolean(e.evidence?.trim());
  const demonstrated = rank(e.status) >= rank('demonstrated');
  const done = [learn, exercise, crit.all, evidence, demonstrated];
  return { done, coreDone, coreTotal: core.length, crit, validated: e.status === 'validated', count: done.filter(Boolean).length };
}

// The status a competency should hold given what has been ticked.
export function derivedStatus(idx, progress, id) {
  const st = stepsOf(idx, progress, id);
  const e = progress.comps[id] || {};
  const ready = st.done[1] && st.done[2] && st.done[3];
  if (e.status === 'validated' && ready) return 'validated';
  if (e.status === 'demonstrated' && ready) return 'demonstrated';
  if (st.done[1]) return 'exercise-done';
  if (st.done[0]) return 'resources-done';
  const touched = st.coreDone > 0 || st.crit.done > 0 || Boolean(e.evidence) || (progress.sessions || []).some((x) => x.ref === id);
  return touched || e.status === 'in-progress' ? 'in-progress' : 'not-started';
}

// One concrete next action for a competency.
export function nextAction(idx, progress, id) {
  const c = idx.byId.get(id);
  const st = stepsOf(idx, progress, id);
  if (missingPrereqs(idx, progress, id).length && !st.count) return { step: -1, text: 'Finish the prerequisites first. You can still read ahead.' };
  if (!st.done[0]) {
    const next = c.learn.find((l) => l.tier === 'core' && !progress.resources[l.res]);
    const r = next && idx.resById.get(next.res);
    return { step: 0, text: r ? `Study ${r.title}` : 'Work through the core resources.', detail: next?.use, res: next?.res };
  }
  if (!st.done[1]) return { step: 1, text: 'Do the practical exercise.' };
  if (!st.done[2]) return { step: 2, text: `Meet the remaining criteria (${st.crit.done} of ${st.crit.total} ticked).` };
  if (!st.done[3]) return { step: 3, text: 'Add a link or note to your evidence.' };
  if (!st.done[4]) return { step: 4, text: 'Everything is in place: mark it as Demonstrated.' };
  if (!st.validated) return { step: 5, text: 'Optional: ask someone qualified to review it.' };
  return { step: 6, text: 'Demonstrated and validated.' };
}

// ─── Sessions: { id, date: 'YYYY-MM-DD', minutes, note, ref } ───
export const minutesOn = (progress, ref) => (progress.sessions || []).filter((s) => s.ref === ref).reduce((a, s) => a + s.minutes, 0);
export const totalMinutes = (progress) => (progress.sessions || []).reduce((a, s) => a + s.minutes, 0);

function weekStart(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // Monday
  return x;
}
export function weekSummary(progress, now = new Date()) {
  const start = weekStart(now);
  const list = (progress.sessions || []).filter((s) => new Date(`${s.date}T12:00:00`) >= start);
  return { minutes: list.reduce((a, s) => a + s.minutes, 0), sessions: list.length };
}
export function weeklyHistory(progress, weeks = 12, now = new Date()) {
  const start = weekStart(now);
  const out = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const a = new Date(start); a.setDate(a.getDate() - 7 * i);
    const b = new Date(a); b.setDate(b.getDate() + 7);
    const minutes = (progress.sessions || []).filter((s) => { const d = new Date(`${s.date}T12:00:00`); return d >= a && d < b; }).reduce((x, s) => x + s.minutes, 0);
    out.push({ week: a.toISOString().slice(0, 10), minutes });
  }
  return out;
}

// Backup health: when the progress file was last exported, and whether anything changed since.
export function backupState(progress, now = new Date()) {
  const last = progress.meta?.lastExported;
  if (!last) return { level: progress.updated ? 'warn' : 'none', days: null, changed: Boolean(progress.updated) };
  const days = Math.floor((now - new Date(last)) / 86400000);
  const changed = Boolean(progress.updated && progress.updated > last);
  return { level: changed && days >= 7 ? 'warn' : 'ok', days, changed };
}
