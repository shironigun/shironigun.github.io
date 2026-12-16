// Pure functions over the curriculum and the learner's progress. No React, no storage:
// everything here is easy to test and to reason about.

import { MAX_ATTEMPTS, canonical, entryKey, mutOf, reviewPart } from './challengeMerge';
import { isSafeKey } from './safeKey';
import { learnUnitsOf, setUnitTick, unitDoneFor, unitId } from './model';
import { byBandOrder, competencyOrder, practicalOrder, prereqsInOrder, projectOrder, projectPrereqsInOrder, resourceOrder } from './sequence';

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

// layers: evidence.layers (their parallel markers); the app passes them from data.js, a curriculum built in a test may omit them.
export function indexCurriculum(cur, layers = []) {
  const byId = new Map(cur.competencies.map((c) => [c.id, c]));
  const resById = new Map(cur.resources.map((r) => [r.id, r]));
  const projById = new Map(cur.projects.map((p) => [p.id, p]));
  // The one competency order (sequence.js). "Unlocks" lists follow it, so no screen orders competencies itself.
  const seq = competencyOrder(cur, layers);
  const dependents = new Map(cur.competencies.map((c) => [c.id, []]));
  const inSeq = [...seq.list.map((i) => byId.get(i.id)), ...seq.unplaced.map((id) => byId.get(id))]; // unplaced: only a cycle, which the build forbids
  for (const c of inSeq) for (const p of c.prereqs) dependents.get(p)?.push(c.id);
  // altFor: a free alternative -> the resources it stands in for, with the competency, built from the sequence (competencies in
  // the Map order, each one's Learn list by position then order). Placements themselves come from resSeq.
  const altFor = new Map(cur.resources.map((r) => [r.id, []]));
  for (const c of inSeq) {
    const learn = c.learn.map((l, i) => ({ l, position: l.position ?? null, order: l.order ?? i + 1 })).sort(byBandOrder);
    for (const { l } of learn) if (l.free) altFor.get(l.free)?.push({ comp: c.id, res: l.res });
  }
  const projSeq = projectOrder(cur, seq);
  const projectsOf = new Map(cur.competencies.map((c) => [c.id, []]));
  for (const p of cur.projects) for (const id of p.competencies) projectsOf.get(id)?.push(p.id);
  for (const c of cur.competencies) for (const p of c.projects || []) {
    const list = projectsOf.get(c.id);
    if (!list.includes(p)) list.push(p);
  }
  // A competency's "Applied in projects" follow the project order (projSeq slot), not the ids.
  const projRank = new Map(projSeq.slots.flatMap((sl, i) => sl.ids.map((id) => [id, i])));
  for (const list of projectsOf.values()) list.sort((a, b) => (projRank.get(a) ?? Infinity) - (projRank.get(b) ?? Infinity));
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
  // Practice challenges (empty while the practice content is switched off) and the five major projects.
  const challenges = cur.challenges || [];
  const chById = new Map(challenges.map((c) => [c.id, c]));
  const majors = cur.projects.filter((p) => p.kind !== 'mini');
  // resSeq and practSeq are built on first use.
  let resSeq; let practSeq;
  return {
    ...cur, challenges, byId, resById, projById, chById, majors, dependents, altFor, projectsOf, topicById, resTopics, seq, layers,
    projSeq,
    get practSeq() { return (practSeq ||= practicalOrder({ ...cur, challenges }, seq, projSeq)); },
    get resSeq() { return (resSeq ||= resourceOrder(cur, seq)); },
  };
}

export const statusOf = (progress, id) => progress.comps[id]?.status || 'not-started';
export const projectStatusOf = (progress, id) => progress.projects[id]?.status || 'not-started';

// ─── Prerequisite enforcement (his decision, 11 Dec 2026: no grandfathering) ───
// Stored progress is never rewritten here. What counts is decided at read time, against the whole chain:
// an item satisfies what depends on it only when its own completion is recorded (a competency's exercise,
// a project delivered) AND every one of its own prerequisites is satisfied, recursively. Imported backups,
// other tabs and hand-edited storage all pass through these functions, so none of them can skip a lock.
const recorded = (idx, progress, id) => (idx.projById.has(id)
  ? PROJECT_STATUSES.indexOf(projectStatusOf(progress, id)) >= 2
  : rank(statusOf(progress, id)) >= MEETS_PREREQ);

// Memoised per progress object (each update makes a new one), so the recursion is computed once per render.
const satisfiedCache = new WeakMap();
export function satisfied(idx, progress, id) {
  let memo = satisfiedCache.get(progress);
  if (!memo) { memo = new Map(); satisfiedCache.set(progress, memo); }
  if (memo.has(id)) return memo.get(id);
  memo.set(id, false); // a cycle (the build check forbids them) can never count as satisfied
  const node = idx.byId.get(id) || idx.projById.get(id);
  const ok = Boolean(node) && recorded(idx, progress, id) && (node.prereqs || []).every((p) => satisfied(idx, progress, p));
  memo.set(id, ok);
  return ok;
}

// Direct prerequisites that are not yet satisfied (each judged on its own whole chain).
// In the order the Map reads them (prereqsInOrder) for a competency; for a project, the order a learner meets them (projectPrereqsInOrder).
// This is the ONE "Needs X first" list: isLocked, lockReason, the panels and Next up all read it.
export function missingPrereqs(idx, progress, id) {
  const node = idx.byId.get(id) || idx.projById.get(id);
  const own = node?.prereqs || [];
  const known = idx.byId.has(id) && idx.seq ? prereqsInOrder(idx.seq, id) : idx.projById.has(id) ? projectPrereqsInOrder(idx.seq, idx.projSeq, node) : [];
  const ordered = [...known, ...own.filter((p) => !known.includes(p))]; // an unknown id (a data error) stays, as before: it is never satisfied
  return ordered.filter((p) => !satisfied(idx, progress, p));
}
export const needsFirst = missingPrereqs;
export const isLocked = (idx, progress, id) => missingPrereqs(idx, progress, id).length > 0;

// Held: completion was recorded (exercise done or more, or a project delivered) but the item is locked now,
// because it was completed before a lock was enforced, a prerequisite was added later, or an upstream step
// was undone. Shown as "Done, waiting on prerequisites"; it counts again by itself once the chain is satisfied.
export const isHeld = (idx, progress, id) => recorded(idx, progress, id) && isLocked(idx, progress, id);

// The status that counts for figures: the stored one, except that a locked competency counts as no further
// than Learn (resources-done) until its chain is satisfied. The stored status itself is untouched.
export function effectiveStatus(idx, progress, id) {
  const s = statusOf(progress, id);
  if (rank(s) > rank('resources-done') && isLocked(idx, progress, id)) return 'resources-done';
  return s;
}
export const effectivelyDemonstrated = (idx, progress, id) => rank(effectiveStatus(idx, progress, id)) >= rank('demonstrated');

export function stateOf(idx, progress, id) {
  const s = statusOf(progress, id);
  if (isLocked(idx, progress, id)) return rank(s) >= MEETS_PREREQ ? 'held' : 'locked';
  if (rank(s) >= rank('demonstrated')) return 'done';
  if (rank(s) >= rank('in-progress')) return 'active';
  return 'available';
}

// Write-side rule for completion steps (exercise, criteria, Demonstrated, review): none while locked.
// Reading ahead, resources, "learned another way", notes and evidence drafts stay open.
export function lockReason(idx, progress, id) {
  const missing = missingPrereqs(idx, progress, id);
  if (!missing.length) return null;
  return `Locked until ${missing.join(', ')} ${missing.length === 1 ? 'is' : 'are'} done, with ${missing.length === 1 ? 'its' : 'their'} own prerequisites. You can still read ahead and draft your evidence.`;
}
export const projectLockReason = (idx, progress, id) => lockReason(idx, progress, id);
// Why a project edit is refused, if it is: the kit is not ready, or prerequisites are missing.
export const projectWriteReason = (idx, progress, id) => (kitReady(idx.projById.get(id) || {}) ? lockReason(idx, progress, id) : KIT_NOT_READY);

// Write-side rule for projects, applied by every project edit: while the project is locked, an edit may not add
// a deliverable tick or raise the status to delivered or validated. What was already stored stays as it was.
// `before` is the entry before the edit, `next` the edited entry (mutated in place).
export function guardProjectWrite(idx, progress, id, before, next) {
  // An id that names an Object.prototype slot is never a project: nothing is written through it.
  if (id === '__proto__' || id === 'constructor' || id === 'prototype') return next;
  // Whatever the lock state, a dangerous key never stays in the deliverables map.
  for (const k of Object.keys(next.deliverables || {})) if (!isSafeKey(k)) delete next.deliverables[k];
  // A mini-project whose simulator kit is not published cannot be started: no new tick, no rise in status.
  if (!kitReady(idx.projById.get(id) || {})) {
    for (const k of Object.keys(next.deliverables || {})) {
      if (!isSafeKey(k)) { delete next.deliverables[k]; continue; }
      if (!before.deliverables?.[k]) delete next.deliverables[k];
    }
    if (PROJECT_STATUSES.indexOf(next.status) > PROJECT_STATUSES.indexOf(before.status)) next.status = before.status;
  }
  // The pasted simulator-report header (evidenceRun) is kept only for a simulation mini-project whose kit is ready;
  // anywhere else an edit cannot add or change it.
  const proj = idx.projById.get(id) || {};
  if (!reportBoxOffered(proj) && next.evidenceRun !== undefined && JSON.stringify(next.evidenceRun) !== JSON.stringify(before.evidenceRun)) {
    if (before.evidenceRun === undefined) delete next.evidenceRun; else next.evidenceRun = before.evidenceRun;
  }
  if (!isLocked(idx, progress, id)) return next;
  for (const k of Object.keys(next.deliverables || {})) {
    if (!isSafeKey(k)) { delete next.deliverables[k]; continue; }
    if (!before.deliverables?.[k]) delete next.deliverables[k];
  }
  const order = (s) => PROJECT_STATUSES.indexOf(s);
  if (order(next.status) > order(before.status) && order(next.status) >= 2) next.status = before.status;
  return next;
}

// The project to work on next, by effective completion (never by stored status alone): the first project, in
// curriculum order, that does not count yet and can be started now; if none can, the first that does not count yet
// (a held project stays next until its prerequisites are done). Null once every project counts.
export function nextProject(idx, progress) {
  // Majors only (D4): a mini-project is never "the next project".
  // In the project order (projSeq), never the array order.
  const open = idx.projSeq.slots.flatMap((s) => s.ids).map((id) => idx.projById.get(id)).filter((p) => p.kind !== 'mini' && !satisfied(idx, progress, p.id));
  if (!open.length) return null;
  const ready = open.find((p) => !isLocked(idx, progress, p.id));
  return ready ? { id: ready.id, ready: true } : { id: open[0].id, ready: false };
}

// A project's state for display: counts (delivered or validated, chain done), held, locked, active (in progress) or ready.
export function projectState(idx, progress, id) {
  if (satisfied(idx, progress, id)) return 'counts';
  if (isHeld(idx, progress, id)) return 'held';
  if (isLocked(idx, progress, id)) return 'locked';
  return projectStatusOf(progress, id) === 'not-started' ? 'ready' : 'active';
}

// The Projects board's four columns. A held project has a delivery on record, so it sits under Delivered, with its
// own state (held) saying it does not count yet. No fifth state, and nothing here changes what counts.
export const PROJECT_COLUMNS = ['locked', 'ready', 'active', 'delivered'];
export const projectColumn = (state) => (state === 'counts' || state === 'held' ? 'delivered' : state);

// The real project-to-project prerequisites, and nothing else: the Projects views draw these, never the order alone.
export const projectDependencies = (idx) => idx.projects.flatMap((p) => p.prereqs.filter((x) => idx.projById.has(x)).map((from) => ({ from, to: p.id })));

// A simulation mini-project (M3) cannot be started until its kit is published (kitUrl is empty until then), so it is
// never shown as startable or completed before that. Every other project is startable.
export const KIT_NOT_READY = "The simulator kit is not ready yet. This mini-project can't be started.";
export const kitReady = (p) => !p.simulation || Boolean(p.kitUrl);
// The box for pasting the simulator report header is offered only for a simulation whose kit is ready.
export const reportBoxOffered = (p) => p.simulation === true && kitReady(p);

// One view model per project, in curriculum order, for every Projects view (Transit Line, Board, focus panel).
// Everything is read from the logic above, never recomputed in the views; it holds no state of its own.
export function projectViews(idx, progress) {
  const next = nextProject(idx, progress);
  return idx.projects.map((p, i) => {
    const state = projectState(idx, progress, p.id);
    const missing = missingPrereqs(idx, progress, p.id);
    const entry = progress.projects[p.id] || {};
    const done = (d) => Boolean(entry.deliverables?.[textKey(d)]);
    const required = projectPrereqsInOrder(idx.seq, idx.projSeq, p).map((id) => ({ id, met: satisfied(idx, progress, id), project: idx.projById.has(id) }));
    return {
      id: p.id,
      kind: p.kind,
      seq: i + 1,
      rank: idx.practSeq.rankOf(p.id),
      project: p,
      phase: p.phase,
      state,
      column: projectColumn(state),
      status: projectStatusOf(progress, p.id),
      isNext: next?.id === p.id,
      nextReady: next?.id === p.id ? next.ready : null,
      required,
      requiredMet: required.filter((r) => r.met).length,
      // What still blocks it, in the needsFirst order (the one "Needs X first" list); the kind split below is for counts only.
      missing,
      missingProjects: missing.filter((x) => idx.projById.has(x)),
      missingCompetencies: missing.filter((x) => idx.byId.has(x)),
      preparation: p.recommended.map((id) => ({ id, done: satisfied(idx, progress, id) })),
      demonstrated: p.competencies.map((id) => ({ id, done: idx.byId.has(id) && effectivelyDemonstrated(idx, progress, id) })),
      deliverablesDone: p.deliverables.filter(done).length,
      deliverablesTotal: p.deliverables.length,
      openDeliverables: p.deliverables.filter((d) => !done(d)),
      hours: p.hours,
      hasEvidence: Boolean(entry.link?.trim()),
      criteria: p.criteria,
      // Mini-projects say whether they can be started; the five major projects carry no such field.
      ...(p.kind === 'mini' ? { startable: kitReady(p), startableReason: kitReady(p) ? null : KIT_NOT_READY } : {}),
    };
  });
}

// The Projects page's one-line summary. Mini-projects are optional practice: every count is of the five major
// projects, and mini-projects are only mentioned (and only when there are any). Practice challenges are mentioned the
// same way, from the challenge items of practicalItems (none while the practice content is off); "n submitted" counts
// distinct challenges with at least one submitted attempt. Challenges never count toward the majors (D4).
export function projectSummary(views, challenges = []) {
  const majors = views.filter((v) => v.kind !== 'mini');
  const minis = views.length - majors.length;
  const count = (k) => majors.filter((v) => v.state === k).length;
  const done = challenges.filter((c) => c.submitted > 0).length;
  return [
    `${count('counts')} of ${majors.length} count`,
    count('ready') && `${count('ready')} ready`,
    count('active') && `${count('active')} in progress`,
    count('held') && `${count('held')} waiting on prerequisites`,
    count('locked') && `${count('locked')} locked`,
    minis > 0 && `${minis} mini-project${minis === 1 ? '' : 's'}`,
    challenges.length > 0 && `${challenges.length} challenge${challenges.length === 1 ? '' : 's'} (${done} submitted)`,
  ].filter(Boolean).join(' · ');
}

// Short labels for the transit line (the full name is in the preview and the panel).
const PROJECT_SHORT = { P1: 'Invoice checker', P2: 'RAG assistant', P3: 'Ticket agent', P4: 'Eval plan', P5: 'Proposal', M1: 'Refund app', M3: 'Ops lifecycle' };
export const projectShort = (p) => PROJECT_SHORT[p.id] || p.name.split(' ').slice(0, 2).join(' ');
// A challenge's caption: at most 14 characters. Kept here (practice.json's schema has no such field); an unknown
// challenge falls back to its title, cut at a word.
export const SHORT_LEN = 14;
const CHALLENGE_SHORT = { CH1: 'Claim failures', CH2: 'Metric review', CH3: 'Eval set audit', CH4: 'Agent access', CH5: 'Release call', CH6: 'Defend release' };
export function challengeShort(c) {
  if (CHALLENGE_SHORT[c.id]) return CHALLENGE_SHORT[c.id];
  let out = '';
  for (const w of String(c.title || c.id).split(/\s+/)) { const next = out ? `${out} ${w}` : w; if (next.length > SHORT_LEN) break; out = next; }
  return out || String(c.title || c.id).slice(0, SHORT_LEN);
}

// One list of every practical item (major project, mini-project, practice challenge) for the Projects line, board and
// header. It only reads: majors and minis come from projectViews (their own lifecycle, held and locked included),
// challenges from challengeState, attemptsOf and attemptScore (theirs). The two lifecycles are never merged, and a
// challenge never gates or counts. Each item: { id, kind: 'major'|'mini'|'challenge', title, short, phase, order,
// state, destination: { kind: 'p'|'h', id } } plus the project view (v) or the challenge's own facts. A challenge's
// phase is the explicit phase in practice.json, never inferred. `order` is the learner's progression order, from practicalOrder (phase, then the anchor slot: a project's unlock point,
// a challenge's best-after); items that tie carry the same `group` and mean no order among themselves. The line, the board and the keys share it.
// A challenge's state: 'new' (not started), 'later' (not started, and its "best after" items are not done: a
// suggestion, never a lock), 'draft' (a draft is open, even after earlier submissions) or 'submitted'.
export const challengeItem = (idx, progress, c) => {
  const list = attemptsOf(progress, c.id);
  const submitted = list.filter((a) => a.submittedAt);
  const scores = submitted.map((a) => attemptScore(c, a)).filter((r) => r.scored).map((r) => r.total);
  const name = (id) => idx.byId.get(id)?.title || idx.projById.get(id)?.name || id;
  const bestAfter = c.bestAfter.map((id) => ({ id, title: name(id), met: satisfied(idx, progress, id) }));
  const draft = list.some((a) => !a.submittedAt);
  const base = challengeState(progress, c.id);
  const met = bestAfter.every((b) => b.met);
  return {
    id: c.id,
    rank: idx.practSeq.rankOf(c.id), kind: 'challenge', title: c.title, short: challengeShort(c), phase: c.phase,
    state: base === 'draft' ? 'draft' : base === 'submitted' ? 'submitted' : met ? 'new' : 'later',
    destination: { kind: 'h', id: c.id },
    type: c.type, minutes: c.minutes, attempts: list.length, submitted: submitted.length, draft,
    best: scores.length ? Math.max(...scores) : null, max: c.rubric.reduce((n, r) => n + r.weight, 0),
    bestAfter, bestAfterMet: met,
  };
};
export function practicalItems(idx, progress, views = projectViews(idx, progress)) {
  const items = [
    ...views.map((v) => ({
      id: v.id, kind: v.kind === 'mini' ? 'mini' : 'major', title: v.project.name, short: projectShort(v.project), phase: v.phase,
      state: v.state, destination: { kind: 'p', id: v.id }, v,
    })),
    ...(idx.challenges || []).map((c) => challengeItem(idx, progress, c)),
  ];
  // Placed by rank in the one project-and-challenge order (idx.practSeq): a bucket, not a sort. Tied items share a group.
  const slot = []; for (const it of items) slot[idx.practSeq.rankOf(it.id)] = it;
  const groupOf = new Map(idx.practSeq.list.map((x) => [x.id, x.group]));
  return slot.filter(Boolean).map((it, order) => ({ ...it, order, group: groupOf.get(it.id) }));
}
// What hovering a challenge shows, as plain lines: title, type, minutes, state, attempts, best after. Built field by
// field from the item, so no brief, rubric, material or reference can reach it.
export const challengePreview = (it) => [
  `${it.id} · ${it.title}`,
  `${it.type === 'defence' ? 'Defence' : 'Diagnostic'} · ${it.minutes} min · Phase ${it.phase}`,
  `${challengeStatus(it)}${it.draft && it.submitted > 0 ? ' · Draft in progress' : ''}`,
  `${it.attempts} of ${MAX_ATTEMPTS} attempts`,
  `Best after ${it.bestAfter.map((b) => `${b.id}${b.met ? ' (done)' : ''}`).join(', ')}`,
];
// The words for a challenge's state, shared by the line's note, the preview and the board.
export const challengeNote = (it) => (it.state === 'draft' ? 'draft open' : it.state === 'submitted' ? `submitted · ${it.submitted}` : it.state === 'later' ? `after ${it.bestAfter.filter((b) => !b.met)[0].id}` : 'not started');
export const challengeStatus = (it) => {
  const s = `Submitted · ${it.submitted} attempt${it.submitted === 1 ? '' : 's'}${it.best === null ? '' : ` · best ${it.best}/${it.max}`}`;
  if (it.state === 'draft') return it.submitted > 0 ? s : 'In progress';
  return it.state === 'submitted' ? s : 'Not started';
};

// The authoritative write rule. The store applies it to every write (store.update), whatever the screen
// did: a competency that is locked once the write is done cannot rise above resources-done (it keeps its
// earlier status if that was higher, so held work stays held), and a locked project cannot gain a
// deliverable tick or rise to delivered or validated. Only rises are checked, so stored progress is never
// lowered here. Rises whose prerequisites are complete, in this write or before, go through.
// `before` is the progress before the write; `next` is the written copy, corrected in place.
// Returns the ids that were held back.
const stripUnsafeKeys = (o) => {
  if (o && typeof o === 'object') for (const k of Object.keys(o)) if (!isSafeKey(k)) delete o[k];
};
// The known maps one level down (not a generic walk): each competency's criteria, each project's deliverables (live and
// kept aside), each ladder rung's show ticks, each challenge attempt's scores, and the archived attempts' scores.
function stripNestedUnsafeKeys(next) {
  const values = (o) => (o && typeof o === 'object' ? Object.values(o) : []);
  for (const e of values(next.comps)) stripUnsafeKeys(e?.criteria);
  for (const e of values(next.projects)) stripUnsafeKeys(e?.deliverables);
  for (const e of values(next.archived)) if (e && typeof e === 'object' && !Array.isArray(e)) { stripUnsafeKeys(e.criteria); stripUnsafeKeys(e.deliverables); }
  stripUnsafeKeys(next.archived?.projects); // the map itself, then each entry
  for (const e of values(next.archived?.projects)) { stripUnsafeKeys(e); stripUnsafeKeys(e?.deliverables); }
  for (const checks of values(next.ladder?.show)) stripUnsafeKeys(checks);
  const attemptsIn = (c) => (Array.isArray(c?.attempts) ? c.attempts : []);
  for (const c of values(next.challenges)) for (const a of attemptsIn(c)) stripUnsafeKeys(a?.scores);
  for (const list of [next.archived?.challengeConflicts, next.archived?.challengeOverflow]) {
    for (const e of Array.isArray(list) ? list : []) { stripUnsafeKeys(e?.attempt?.scores); stripUnsafeKeys(e?.scores); }
  }
}
export function enforceWrite(idx, before, next) {
  const refused = new Set();
  // Dangerous keys never stay in a map keyed by data, including entries this function would otherwise pass through untouched.
  for (const map of ['comps', 'projects', 'resources', 'units', 'topics', 'archived', 'challenges']) stripUnsafeKeys(next[map]);
  stripUnsafeKeys(next.prefs?.detail);
  stripUnsafeKeys(next.ladder?.show);
  stripNestedUnsafeKeys(next);
  for (let pass = 0; pass < 200; pass += 1) {
    const view = { ...next }; // a fresh object each pass: satisfied() caches per progress object
    let changed = false;
    for (const [id, e] of Object.entries(next.comps || {})) {
      if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
      if (!idx.byId.has(id) || !e) continue;
      const was = before.comps?.[id]?.status || 'not-started';
      if (rank(e.status) > rank(was) && rank(e.status) > rank('resources-done') && isLocked(idx, view, id)) {
        e.status = STATUS_ORDER[Math.max(rank(was), rank('resources-done'))];
        refused.add(id);
        changed = true;
      }
    }
    for (const [id, x] of Object.entries(next.projects || {})) {
      if (id === '__proto__' || id === 'constructor' || id === 'prototype') continue;
      if (!idx.projById.has(id) || !x) continue;
      const b = before.projects?.[id] || { status: 'not-started', deliverables: {} };
      const key = `${x.status}|${Object.keys(x.deliverables || {}).length}|${JSON.stringify(x.evidenceRun)}`;
      x.deliverables ||= {};
      guardProjectWrite(idx, view, id, b, x);
      if (key !== `${x.status}|${Object.keys(x.deliverables).length}|${JSON.stringify(x.evidenceRun)}`) { refused.add(id); changed = true; }
    }
    if (!changed) break; // repeat so a rise refused here also holds back anything that relied on it
  }
  guardChallenges(before, next, refused);
  return [...refused];
}

// Edits never lower a stored status by accident. An edit may move a status back only when that same edit
// removed something the status rests on: unticking a deliverable (projects), or unticking the exercise or a
// criterion, unticking Learn, or clearing the evidence (competencies). Editing a link, evidence text or notes
// otherwise leaves the stored status exactly as it was. Effective completion still follows the prerequisite chain.

// Projects. `before` is the stored entry before the edit, `next` the edited copy (mutated in place).
// Returns { downgraded } so the caller can explain the change and offer Undo.
export function projectAfterEdit(idx, progress, id, before, next) {
  if (id === '__proto__' || id === 'constructor' || id === 'prototype') return { downgraded: false };
  guardProjectWrite(idx, progress, id, before, next);
  const removed = Object.keys(before.deliverables || {}).some((k) => before.deliverables[k] && !next.deliverables?.[k]);
  let downgraded = false;
  if (['delivered', 'validated'].includes(next.status) && removed) { next.status = 'in-progress'; downgraded = true; }
  if (next.status === 'not-started' && Object.keys(next.deliverables || {}).length) next.status = 'in-progress';
  return { downgraded };
}

// Tick or untick one learning unit (everywhere: the competency Learn tab and the resource page). The unit has one state; every
// competency that places it as START or PRACTISE re-derives its status (it can only reach resources-done from here: a unit tick sets no
// exercise, criterion, evidence, topic, project, challenge or Demonstrated, and enforceWrite still runs on top of this).
export function tickUnit(idx, draft, unit, on) {
  const was = structuredClone(draft);
  const res = unit.split('#')[0];
  setUnitTick(draft, unit, idx.resById.get(res), on);
  const stamp = new Date().toISOString();
  for (const c of idx.competencies) {
    if (!learnUnitsOf(c).some((u) => u.unit === unit)) continue;
    const next = statusAfterEdit(idx, was, draft, c.id);
    if (next === (draft.comps[c.id]?.status || 'not-started')) continue;
    draft.comps[c.id] = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false, ...draft.comps[c.id], status: next, updated: stamp };
  }
}

// The line shown when the Learn step is complete but its units are not: the count stays honest, the step keeps what was recorded.
export function learnNote(steps) {
  if (!steps.done[0] || steps.learnTotal === 0 || steps.unitsComplete) return null;
  return `Previously recorded as complete; ${steps.learnTotal - steps.learnDone} of ${steps.learnTotal} learning units remain unticked.`;
}

// Competencies. `before` and `after` are the whole progress before and after the edit.
export function statusAfterEdit(idx, before, after, id) {
  const prev = before.comps[id]?.status || 'not-started';
  const next = derivedStatus(idx, after, id);
  if (rank(next) >= rank(prev)) return next;
  const a = stepsOf(idx, before, id).done;
  const b = stepsOf(idx, after, id).done;
  return [0, 1, 2, 3].some((i) => a[i] && !b[i]) ? next : prev;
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
  if (rank(next) >= MEETS_PREREQ && rank(next) > rank(entry.status)) {
    const locked = lockReason(idx, progress, id);
    if (locked) return locked;
  }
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
  let held = 0;
  for (const c of list) {
    // Effective status: a held competency counts no further than Learn until its chain is satisfied.
    const s = effectiveStatus(idx, progress, c.id);
    counts[s] += 1;
    score += weight(s);
    if (isHeld(idx, progress, c.id)) held += 1;
  }
  const demonstrated = counts.demonstrated + counts.validated;
  return { total: list.length, counts, demonstrated, held, pct: list.length ? score / list.length : 0 };
}


export function currentPhase(idx, progress) {
  for (const ph of idx.phases) {
    const essentials = idx.competencies.filter((c) => c.phase === ph.id && c.priority === 'E');
    if (essentials.some((c) => !effectivelyDemonstrated(idx, progress, c.id))) return ph.id;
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
  // Learn = every START and PRACTISE unit of THIS competency (a unit counts by its position here). learnDone/learnTotal count units
  // only: they are never raised because the step is complete by `learned` or by a stored status (see learnNote).
  const need = learnUnitsOf(c);
  const isDone = (u) => unitDoneFor(progress, u.unit, idx.resById.get(u.res));
  const learnDone = need.filter(isDone).length;
  const coreDone = need.filter((u) => u.position === 'START' && isDone(u)).length; const coreTotal = need.filter((u) => u.position === 'START').length;
  const unitsComplete = need.length > 0 && learnDone === need.length;
  const learn = Boolean(e.learned) || unitsComplete || rank(e.status) >= rank('resources-done');
  const exercise = Boolean(e.exercise) || rank(e.status) >= rank('exercise-done');
  const crit = criteriaState(progress, c);
  const evidence = Boolean(e.evidence?.trim());
  const demonstrated = rank(e.status) >= rank('demonstrated');
  const done = [learn, exercise, crit.all, evidence, demonstrated];
  return { done, coreDone, coreTotal, learnDone, learnTotal: need.length, unitsComplete, crit, validated: e.status === 'validated', count: done.filter(Boolean).length };
}

// The status a competency should hold given what has been ticked.
// Backstop for every write: while the competency is locked, an edit can never raise its status above
// what was already stored or Learn, whichever is higher. A held competency keeps its recorded status
// (no silent rewrite); a locked one cannot gain a new completion, however the tick got there.
export function derivedStatus(idx, progress, id) {
  const st = stepsOf(idx, progress, id);
  const e = progress.comps[id] || {};
  const ready = st.done[1] && st.done[2] && st.done[3];
  let next;
  if (e.status === 'validated' && ready) next = 'validated';
  else if (e.status === 'demonstrated' && ready) next = 'demonstrated';
  else if (st.done[1]) next = 'exercise-done';
  else if (st.done[0]) next = 'resources-done';
  else {
    const touched = st.learnDone > 0 || st.crit.done > 0 || Boolean(e.evidence) || (progress.sessions || []).some((x) => x.ref === id);
    next = touched || e.status === 'in-progress' ? 'in-progress' : 'not-started';
  }
  if (rank(next) > rank(e.status) && rank(next) > rank('resources-done') && isLocked(idx, progress, id)) {
    return STATUS_ORDER[Math.max(rank(e.status), rank('resources-done'))];
  }
  return next;
}

// One concrete next action for a competency.
export function nextAction(idx, progress, id) {
  const c = idx.byId.get(id);
  const st = stepsOf(idx, progress, id);
  if (isHeld(idx, progress, id)) return { step: -1, text: 'Done, waiting on prerequisites. It counts again once they are done.' };
  if (isLocked(idx, progress, id)) return { step: -1, text: 'Finish the prerequisites first. You can still read ahead.' };
  if (!st.done[0]) {
    const need = learnUnitsOf(c).find((u) => !unitDoneFor(progress, u.unit, idx.resById.get(u.res))); // START first, then PRACTISE, in Learn order
    const next = need && c.learn.find((l) => unitId(l) === need.unit);
    const r = next && idx.resById.get(next.res);
    const sec = next?.section && r?.sections?.find((s) => s.key === next.section);
    return { step: 0, text: r ? `Study ${r.title}${sec ? ` (${sec.title})` : ''}` : 'Work through the Start here and Practise units.', detail: next?.use, res: next?.res };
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

// A year of logged study, day by day, for the activity graph: 53 weeks of Monday-to-Sunday columns ending this
// week. Each day has its date, minutes and number of sessions; days after today are marked future. Real data only.
export function dailyHistory(progress, weeks = 53, now = new Date()) {
  const iso = (x) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const byDay = new Map();
  for (const s of progress.sessions || []) {
    const e = byDay.get(s.date) || { minutes: 0, sessions: 0 };
    e.minutes += s.minutes; e.sessions += 1;
    byDay.set(s.date, e);
  }
  const today = iso(now);
  const start = weekStart(now);
  start.setDate(start.getDate() - 7 * (weeks - 1));
  const out = [];
  for (let w = 0; w < weeks; w += 1) {
    const days = [];
    for (let i = 0; i < 7; i += 1) {
      const x = new Date(start); x.setDate(x.getDate() + w * 7 + i);
      const date = iso(x);
      const e = byDay.get(date) || { minutes: 0, sessions: 0 };
      days.push({ date, minutes: e.minutes, sessions: e.sessions, future: date > today });
    }
    out.push(days);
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

// Overview funnel (a view only: the progress model is unchanged). Each stage counts the competencies that reached it AND every
// stage before it, so the counts never rise from one stage to the next. Validated is a subset of Demonstrated: it needs the
// real 'validated' status (Demonstrated plus a named reviewer) and is never added to Demonstrated.
export const FUNNEL_STEPS = ['Learn complete', 'Exercise done', 'Criteria met', 'Evidence added', 'Demonstrated', 'Validated'];
export function stepFunnel(idx, progress) {
  const counts = FUNNEL_STEPS.map(() => 0);
  for (const c of idx.competencies) {
    // Demonstrated counts as the rest of the roadmap does: a held competency is not Demonstrated yet.
    const demo = effectivelyDemonstrated(idx, progress, c.id);
    // A Demonstrated status was only grantable after the exercise, every criterion and evidence (CompetencyDetail canDemonstrate),
    // so it counts as having reached them, the way stepsOf already counts Learn and Exercise from the status. Otherwise a criterion
    // reworded after the fact would drop it from this Demonstrated count while the header, matrix and ladder still count it.
    const done = stepsOf(idx, progress, c.id).done.slice(0, 4).map((d) => d || demo);
    done.push(demo);
    done.push(demo && effectiveStatus(idx, progress, c.id) === 'validated');
    for (let i = 0; i < done.length && done[i]; i += 1) counts[i] += 1;
  }
  return FUNNEL_STEPS.map((name, i) => ({ name, count: counts[i], ...(i === 5 ? { subsetOf: 'Demonstrated' } : {}) }));
}

// Demonstrated competencies at the end of each of the last `weeks` weeks (Monday to Sunday), from the date
// each was last updated while Demonstrated or Validated. Cumulative, oldest first.
export function demonstratedHistory(progress, weeks = 12, now = new Date()) {
  const start = weekStart(now);
  const dates = Object.values(progress.comps || {}).filter((e) => ['demonstrated', 'validated'].includes(e.status)).map((e) => (e.updated ? new Date(e.updated) : null));
  const out = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const end = new Date(start); end.setDate(end.getDate() - 7 * i + 7);
    out.push({ week: new Date(end.getTime() - 7 * 86400000).toISOString().slice(0, 10), count: dates.filter((d) => !d || d < end).length });
  }
  return out;
}

// ─── Practice challenges (Plan A, Task 6) ───
// Attempts live in progress.challenges[id].attempts. These functions change the progress they are given (the draft copy
// inside store.update), exactly as the screens do, and return what happened. None of them touches isLocked or satisfied:
// challenges never gate anything. Practice is honour system; the label says so wherever a challenge appears.
export const attemptsOf = (progress, id) => progress.challenges?.[id]?.attempts || [];
export const challengeById = (idx, id) => idx.chById?.get(id) || null;
export const challengesAfter = (idx, id) => (idx.challenges || []).filter((c) => c.bestAfter.includes(id));
const iso = (now) => new Date(now ?? Date.now()).toISOString();
const byStart = (a, b) => (Date.parse(a.startedAt) - Date.parse(b.startedAt)) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const put = (progress, cid, attempt) => {
  if (cid === '__proto__' || cid === 'constructor' || cid === 'prototype') return;
  progress.challenges ||= {};
  const list = (progress.challenges[cid] ||= { attempts: [] }).attempts;
  list.push(attempt);
  list.sort(byStart);
};
const findAttempt = (progress, cid, attemptId) => attemptsOf(progress, cid).find((a) => a.id === attemptId);

// 'draft' while one is open (even after an earlier submission), else 'submitted' once any attempt was submitted.
export function challengeState(progress, id) {
  const list = attemptsOf(progress, id);
  if (list.some((a) => !a.submittedAt)) return 'draft';
  return list.length ? 'submitted' : 'new';
}

// The reference answers are shown only after an attempt at that same challenge was submitted.
export const canRevealReference = (progress, id) => attemptsOf(progress, id).some((a) => Boolean(a.submittedAt));

// A questions file for the qa10 format: { "questions": [10 non-empty strings] }, as an object or JSON text.
export function parseQuestionsFile(raw) {
  let v = raw;
  if (typeof raw === 'string') { try { v = JSON.parse(raw); } catch { return null; } }
  const q = v?.questions;
  if (!Array.isArray(q) || q.length !== 10 || !q.every((x) => typeof x === 'string' && x.trim() && x.length <= 2000)) return null;
  return q.map((x) => x.trim());
}

// What the screen keeps after loading a questions file, in the shape startAttempt takes as opts: { questions: <the file> }.
// parseQuestionsFile returns the bare list of ten, which startAttempt would reject, so the list is wrapped back into the
// file's shape here, in one tested place. Null when the file is not a valid questions file.
export function questionsStartOpts(raw) {
  const questions = parseQuestionsFile(raw);
  return questions ? { questions: { questions } } : null;
}

const newAttemptId = (at) => `a${Date.parse(at).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Start, or resume the open draft (one draft per challenge). 10 attempts per challenge, drafts included.
// opts.questions is the loaded questions file, needed by qa10 challenges.
export function startAttempt(progress, ch, now, opts = {}) {
  const list = attemptsOf(progress, ch.id);
  const open = list.find((a) => !a.submittedAt);
  if (open) return { attemptId: open.id };
  if (list.length >= MAX_ATTEMPTS) return { refused: 'limit' };
  let questions = null;
  if (ch.format === 'qa10') {
    questions = parseQuestionsFile(opts.questions);
    if (!questions) return { refused: 'questions-missing' };
  }
  const at = iso(now);
  const attempt = { id: newAttemptId(at), startedAt: at, editedAt: at, submittedAt: null, scores: {}, afterReveal: list.some((a) => a.submittedAt) };
  if (questions) Object.assign(attempt, { questions, qa: [], review: [] }); else attempt.answer = '';
  put(progress, ch.id, attempt);
  return { attemptId: attempt.id };
}

// Text format: save the draft answer.
export function setAnswer(progress, ch, attemptId, text, now) {
  const a = findAttempt(progress, ch.id, attemptId);
  if (!a || a.submittedAt || ch.format === 'qa10') return { refused: 'not-editable' };
  a.answer = String(text).slice(0, 20000);
  a.editedAt = iso(now);
  return { ok: true };
}

// qa10: record the answer to the current question and lock it. The next question is revealed only after this.
export function answerNext(progress, ch, attemptId, text, now) {
  const a = findAttempt(progress, ch.id, attemptId);
  if (!a || a.submittedAt || !Array.isArray(a.questions)) return { refused: 'not-open' };
  if (a.qa.length >= a.questions.length) return { refused: 'all-answered' };
  const at = iso(now);
  const index = a.qa.length;
  a.qa.push({ index, answer: String(text).slice(0, 20000), answeredAt: at });
  a.editedAt = at;
  return { index };
}

// qa10: the one question to show now, or null once all are answered. Later questions are never returned.
export function currentQuestion(progress, ch, attemptId) {
  const a = findAttempt(progress, ch.id, attemptId);
  if (!a || a.submittedAt || !Array.isArray(a.questions) || a.qa.length >= a.questions.length) return null;
  return { index: a.qa.length, text: a.questions[a.qa.length], total: a.questions.length };
}

// Overtime is computed, never stored.
export const isOvertime = (attempt, ch) => Boolean(attempt.submittedAt) && Date.parse(attempt.submittedAt) - Date.parse(attempt.startedAt) > ch.minutes * 60000;
// What the screen asks the learner to confirm before submitting (the confirmation itself is UI-only).
export const isIncomplete = (attempt) => (Array.isArray(attempt.questions) ? attempt.qa.length < 10 : !String(attempt.answer || '').trim());

// Submission is always allowed, overtime or incomplete; what was written is recorded exactly.
export function submitAttempt(progress, ch, attemptId, now) {
  const a = findAttempt(progress, ch.id, attemptId);
  if (!a) return { refused: 'not-found' };
  if (a.submittedAt) return { refused: 'already-submitted' };
  const at = iso(now);
  a.submittedAt = at;
  a.editedAt = at;
  return { submitted: true, overtime: isOvertime(a, ch), incomplete: isIncomplete(a) };
}

// Self-scoring and review notes, after submission only. Each edit sets scoredAt (enforceWrite also guarantees it).
export function setScores(progress, ch, attemptId, patch, now) {
  const a = findAttempt(progress, ch.id, attemptId);
  if (!a || !a.submittedAt) return { refused: 'not-submitted' };
  if (patch.scores) a.scores = { ...patch.scores };
  if (patch.review) a.review = patch.review.map((r) => ({ ...r }));
  a.scoredAt = iso(now);
  return { ok: true };
}

// Bring back what a conflict or the ten-attempt limit archived. The archive entry is never removed or edited.
// Returns { attemptId } (also when it was already restored), or { refused }.
export function restoreConflict(progress, key, now) {
  const arch = (progress.archived ||= {});
  const conflicts = (arch.challengeConflicts ||= []);
  const overflow = (arch.challengeOverflow ||= []);
  const entry = conflicts.find((e) => e.key === key);
  const over = entry ? null : overflow.find((e) => e.key === key);
  const e = entry || over;
  if (!e) return { refused: 'not-found' };
  const cid = e.challengeId;
  if (cid === '__proto__' || cid === 'constructor' || cid === 'prototype') return { refused: 'not-found' };
  const at = iso(now);
  const list = attemptsOf(progress, cid);
  if (over) { // overflow: back with its original id, if there is room
    if (list.some((a) => a.id === e.attempt.id)) return { attemptId: e.attempt.id };
    if (list.length >= MAX_ATTEMPTS) return { refused: 'limit' };
    put(progress, cid, structuredClone(e.attempt));
    return { attemptId: e.attempt.id };
  }
  if (e.kind === 'review') { // swap the scores and notes in; the ones replaced are archived first
    const target = list.find((a) => a.id === e.attempt.id);
    if (!target || !target.submittedAt) return { refused: 'attempt-missing' };
    if (canonical([target.scores, target.review]) === canonical([e.attempt.scores, e.attempt.review])) return { attemptId: target.id };
    const current = reviewPart(target);
    const k = entryKey(cid, 'review', current);
    if (!conflicts.some((x) => x.key === k)) { conflicts.push({ key: k, challengeId: cid, kind: 'review', archivedAt: at, attempt: current }); conflicts.sort((a, b) => (a.key < b.key ? -1 : 1)); }
    target.scores = structuredClone(e.attempt.scores);
    if (e.attempt.review) target.review = structuredClone(e.attempt.review); else delete target.review;
    target.scoredAt = at;
    return { attemptId: target.id };
  }
  const id = `r-${e.key.slice(0, 12)}`;
  if (list.some((a) => a.id === id)) return { attemptId: id };
  if (list.length >= MAX_ATTEMPTS) return { refused: 'limit' };
  if (e.kind === 'draft') {
    if (list.some((a) => !a.submittedAt)) return { refused: 'draft-open' };
    put(progress, cid, { ...structuredClone(e.attempt), id, editedAt: at, submittedAt: null });
  } else {
    put(progress, cid, { ...structuredClone(e.attempt), id });
  }
  return { attemptId: id };
}

// ─── The challenge drawer's helpers (Plan A, Task 11). Pure, so the screen only draws what these decide. ───
export const LIMIT_MESSAGE = "You've made 10 attempts at this challenge. Earlier ones are kept; no new attempt can start.";

// The rubric comes from the challenge itself (practice.json), so scoring never waits for a reference file. A score is a
// whole number from 0 up to the criterion's weight; the total is out of the weights' sum.
export const clampScore = (weight, n) => Math.max(0, Math.min(weight, Math.round(Number(n))));
export function attemptScore(ch, attempt) {
  let total = 0;
  for (const r of ch.rubric) { const s = attempt.scores?.[r.key]; if (Number.isFinite(s)) total += clampScore(r.weight, s); }
  return { total, max: ch.rubric.reduce((n, r) => n + r.weight, 0), scored: Boolean(attempt.scoredAt) };
}

// This challenge's archived entries: sync or import conflicts, and attempts pushed past the ten-attempt limit.
export function challengeArchive(progress, id) {
  const a = progress.archived || {};
  return {
    conflicts: (a.challengeConflicts || []).filter((e) => e.challengeId === id),
    overflow: (a.challengeOverflow || []).filter((e) => e.challengeId === id),
  };
}

// What each restore does, in the learner's words (Plan A Task 11's table). The entry itself is always kept.
export const RESTORE_LABEL = {
  submission: 'Restore as a separate attempt',
  draft: 'Continue this draft',
  review: 'Use these scores and notes',
  overflow: 'Bring back',
};
const REFUSAL_TEXT = {
  limit: LIMIT_MESSAGE,
  'draft-open': 'This challenge already has a draft open. Submit it first.',
  'attempt-missing': 'The attempt these scores belong to is not here.',
  'not-found': 'That archived entry is no longer here.',
};
export const restoreRefusal = (reason) => REFUSAL_TEXT[reason] || 'That could not be restored.';

// For one archived entry (isOverflow: it came from challengeOverflow): the button's label, whether it is already
// restored (a second press would do nothing) and why it is blocked right now, if it is. Mirrors restoreConflict.
export function restoreOption(progress, entry, isOverflow = false) {
  const kind = isOverflow ? 'overflow' : entry.kind;
  const list = attemptsOf(progress, entry.challengeId);
  const derived = `r-${entry.key.slice(0, 12)}`;
  let done = false;
  let blocked = null;
  if (kind === 'review') {
    const target = list.find((a) => a.id === entry.attempt.id);
    if (!target || !target.submittedAt) blocked = 'attempt-missing';
    else done = canonical([target.scores, target.review]) === canonical([entry.attempt.scores, entry.attempt.review]);
  } else {
    done = list.some((a) => a.id === (kind === 'overflow' ? entry.attempt.id : derived));
    if (!done && list.length >= MAX_ATTEMPTS) blocked = 'limit';
    else if (!done && kind === 'draft' && list.some((a) => !a.submittedAt)) blocked = 'draft-open';
  }
  return { kind, label: RESTORE_LABEL[kind], done, blocked, message: blocked ? restoreRefusal(blocked) : null };
}

// The challenge to offer next on the Overview: a draft in progress first, then the first one (in curriculum order) that
// is not submitted yet and whose "best after" competencies and projects are all satisfied; if none is ready, the first
// not yet submitted (ready: false, like nextProject). Null when there are no challenges or all are submitted.
export function nextChallenge(idx, progress) {
  const open = (idx.challenges || []).filter((c) => challengeState(progress, c.id) !== 'submitted');
  if (!open.length) return null;
  const draft = open.find((c) => challengeState(progress, c.id) === 'draft');
  const ready = (c) => c.bestAfter.every((id) => satisfied(idx, progress, id));
  const pick = draft || open.find(ready);
  const c = pick || open[0];
  return { id: c.id, challenge: c, state: challengeState(progress, c.id), ready: Boolean(draft) || ready(c) };
}

// The write rule for challenges, applied to every write (inside enforceWrite). Pins what must never change: an attempt's
// start and afterReveal flag, the questions once loaded, every locked qa answer, and, once submitted, the whole of
// answer, qa, questions and submittedAt. Scores and notes are for after submission; each edit sets scoredAt.
// Attempts cannot be removed by a write. Corrections are made in place; the challenge ids touched are reported.
function guardChallenges(before, next, refused) {
  for (const [cid, bc] of Object.entries(before.challenges || {})) {
    if (cid === '__proto__' || cid === 'constructor' || cid === 'prototype') continue;
    next.challenges ||= {};
    const nl = (next.challenges[cid] ||= { attempts: [] });
    if (!Array.isArray(nl.attempts)) nl.attempts = [];
    for (const b of bc.attempts || []) {
      const n = nl.attempts.find((x) => x?.id === b.id);
      if (!n) { nl.attempts.push(structuredClone(b)); nl.attempts.sort(byStart); refused.add(cid); continue; }
      const pinned = () => canonical([n.startedAt, n.afterReveal, n.questions, n.qa?.slice(0, b.qa?.length ?? 0), b.submittedAt ? [n.submittedAt, n.answer, n.qa] : null, b.submittedAt ? null : [n.scores, n.review, n.scoredAt]]);
      const was = pinned();
      const mirror = (k) => { if (b[k] === undefined) delete n[k]; else n[k] = structuredClone(b[k]); };
      mirror('startedAt'); mirror('afterReveal');
      if (b.questions !== undefined) mirror('questions');
      if (b.qa !== undefined) n.qa = [...structuredClone(b.qa), ...(Array.isArray(n.qa) ? n.qa.slice(b.qa.length) : [])];
      if (b.submittedAt) { mirror('submittedAt'); mirror('answer'); if (b.qa !== undefined) mirror('qa'); } else { mirror('scores'); mirror('review'); mirror('scoredAt'); }
      if (pinned() !== was) refused.add(cid);
      if (b.submittedAt && canonical(mutOf(n)) !== canonical(mutOf(b)) && !(Date.parse(n.scoredAt) > Date.parse(b.scoredAt || 0))) n.scoredAt = new Date().toISOString();
    }
  }
}

// The challenge label, verbatim, wherever a challenge appears (Plan A, global constraints).
export const CHALLENGE_LABEL = "Self-study, honour system. The reference answers are in this site's public source. The app shows them only after you submit, but it does not protect them.";

// What the Overview's "Practice challenge" card shows, and nothing more: title, type, minutes, what it is best after,
// the label. It is built field by field, so no brief, rubric, materials or reference can reach the card. Null when there
// is no challenge to offer (including while the practice content is switched off).
export function challengeCard(idx, progress) {
  const next = nextChallenge(idx, progress);
  if (!next) return null;
  const c = next.challenge;
  const name = (id) => idx.byId.get(id)?.title || idx.projById.get(id)?.name || id;
  return {
    id: c.id,
    title: c.title,
    type: c.type,
    minutes: c.minutes,
    bestAfter: c.bestAfter.map((id) => ({ id, title: name(id) })),
    state: next.state,
    ready: next.ready,
    label: CHALLENGE_LABEL,
  };
}
