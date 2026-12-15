// The tab view-models (Batch 5a): every list a screen shows for competencies is built here from the ONE sequence (idx.seq), so no
// tab can invent its own order. Pure: no React, no storage. Lists are filters over seq.list (filterSequence), never sorts; the only
// ordering decisions in this file are "which slot is first" and they read the engine's slots, never ids, titles or file order.
import { filterSequence, readyInOrder } from './sequence';
import { effectivelyDemonstrated, needsFirst, nextAction, rank, satisfied, statusOf, stepsOf, textKey } from './logic';
import { rungRequirements } from './ladder';

// Which parts of the tab migration are merged. The guard test (roadmap-tabs-guard) reads this: once '5c' is listed, no legacy
// ordering site may remain pending. 5b and 5c add their entry in their own PR.
export const MIGRATED = ['5a'];

export { needsFirst };

const NO_LAYER = 'none';
export const layerLabel = (idx, layer) => (layer === null || layer === undefined ? 'Leadership (no layer)' : idx.layers?.find((l) => l.id === layer)?.name || `Layer ${layer}`);

// ---------- Next up ----------
// Three separate ideas: display order (idx.seq), readiness (every direct prerequisite met: the app's satisfied(), the same rule as
// isLocked and needsFirst) and the recommendation (this). Focus, priority, hours and dependents never change the order.
// -> { primary, group, anyOrder, then, waiting, ready }
//   primary: the first ready item that is in progress (among ordered slots), else the first ready item; null when the next ready
//            slot is an unordered group. group: every ready member of that group (a set: its array order means nothing).
//   then: the first two other ready items in sequence order (an unordered group ends the list, it is never sampled).
//   waiting: in-progress items that are not ready, each with the prerequisites they need first.
//   ready: every ready slot in order, [{ ids, ordered }], for tests and for callers that need the whole set.
// only: an optional Set of ids to restrict to (a rung's map).
export function nextUp(idx, progress, only = null) {
  const done = (id) => effectivelyDemonstrated(idx, progress, id);
  const inProgress = (id) => rank(statusOf(progress, id)) >= rank('in-progress');
  let slots = readyInOrder(idx.seq, done, (id) => satisfied(idx, progress, id));
  if (only) slots = slots.map((s) => ({ ...s, ids: s.ids.filter((id) => only.has(id)) })).filter((s) => s.ids.length);
  const pick = (id, reason) => ({ id, reason, inFocus: progress.focus.includes(id), inProgress: inProgress(id), action: nextAction(idx, progress, id) });
  // An unordered first slot always leads; the resume rule applies only when the first ready slot is ordered.
  const lead = (slots[0] && !slots[0].ordered ? slots[0] : slots.find((s) => s.ordered && inProgress(s.ids[0]))) || slots[0] || null;
  const out = { primary: null, group: [], anyOrder: false, then: [], waiting: [], ready: slots.map(({ ids, ordered }) => ({ ids, ordered })) };
  if (lead) {
    if (lead.ordered) out.primary = pick(lead.ids[0], inProgress(lead.ids[0]) ? 'You started it and it is still ready.' : 'The next ready item in the Map order.');
    else { out.anyOrder = true; out.group = lead.ids.map((id) => pick(id, 'Ready, with no order among these.')); }
    for (const s of slots) {
      if (s === lead) continue;
      if (!s.ordered) break; // an unordered group is never sampled
      if (out.then.length < 2) out.then.push(pick(s.ids[0], 'Also ready, next in the Map order.'));
    }
  }
  const readyIds = new Set(slots.flatMap((s) => s.ids));
  for (const i of filterSequence(idx.seq, (x) => (!only || only.has(x.id)) && !readyIds.has(x.id) && inProgress(x.id) && !done(x.id))) {
    const needs = needsFirst(idx, progress, i.id);
    if (needs.length) out.waiting.push({ id: i.id, needs });
  }
  return out;
}

// The competencies the Map flags as "next": the primary, or every ready member of an unordered group, never one picked from it.
export function nextMarker(idx, progress, only = null) {
  const n = nextUp(idx, progress, only);
  return new Set(n.primary ? [n.primary.id] : n.group.map((g) => g.id));
}

// Your focus (at most three), read in the Map order. Inside one unordered slot the learner's own insertion order is kept.
export function focusInOrder(idx, progress) {
  const out = [];
  for (const s of idx.seq.slots) for (const id of progress.focus) if (s.ids.includes(id)) out.push(id);
  return out;
}

// Any set of competency ids, read in the Map order (ids not in the sequence are dropped).
export const inOrder = (idx, ids) => { const set = new Set(ids); return idx.seq.list.filter((i) => set.has(i.id)).map((i) => i.id); };

// ---------- Map ----------
// The competencies a map path draws, in sequence order. path 'all' is the whole sequence; a pillar path is that pillar plus the
// shared foundations it needs, at their real position. pillars and only are further filters; a filter never reorders.
export function pathItems(idx, { path = 'all', pillars = [], only = null } = {}) {
  const pillarOf = (i) => idx.byId.get(i.id).pillar;
  const base = path === 'all' ? idx.seq.list : filterSequence(idx.seq, (i) => pillarOf(i) === path, { pullIn: (i) => pillarOf(i) === 'SF' });
  return base.filter((i) => (!pillars.length || pillars.includes(pillarOf(i))) && (!only || only.has(i.id)));
}

// The spine: per phase, consecutive runs of one layer. A run ends when the layer changes; a layer is never gathered into one distant
// group (so SF-03, SF-01 and PM-08 stay where the order puts them). The unlayered leadership slot is one honest run with no order.
// -> [{ phase, runs: [{ key, layer, label, parallel, ordered, ids }] }]
export function mapSpine(idx, items) {
  const phases = [];
  for (const i of items) {
    let ph = phases.at(-1);
    if (!ph || ph.phase !== i.phase) { ph = { phase: i.phase, runs: [] }; phases.push(ph); }
    let run = ph.runs.at(-1);
    if (!run || run.layer !== i.layer) {
      run = { key: `${i.phase}-${i.layer ?? NO_LAYER}-${ph.runs.length}`, layer: i.layer, label: layerLabel(idx, i.layer), parallel: i.stage.parallelGroup !== null, ordered: i.group === null, ids: [] };
      ph.runs.push(run);
    }
    run.ids.push(i.id);
  }
  return phases;
}
// Which side of the spine a card sits on: the parity of its place in the sequence, so a card never switches sides under a filter.
export const spineSide = (idx, id) => (idx.seq.indexOf(id) % 2 === 0 ? 'left' : 'right');

// The grid: phase rows x pillar columns; each cell is the sequence restricted to that phase and pillar. Layer is a tag, not a grouping.
export function mapGrid(idx, items = idx.seq.list) {
  return idx.phases.map((ph) => ({
    phase: ph.id,
    cells: Object.fromEntries(['SF', 'PM', 'AI', 'EV', 'GV'].map((p) => [p, items.filter((i) => i.phase === ph.id && idx.byId.get(i.id).pillar === p)])),
  }));
}

// ---------- Today ----------
// Layer x phase: four layer rows plus "Leadership (no layer)" so all competencies are counted. Each cell keeps learned (the Learn step)
// apart from demonstrated; learned >= demonstrated always. No percentage anywhere.
export function layerMatrix(idx, progress, pillar = null) {
  const rows = [...idx.layers.map((l) => ({ key: l.id, label: l.name, parallel: l.parallelGroup !== null })), { key: NO_LAYER, label: 'Leadership (no layer)', parallel: false }];
  const cells = Object.fromEntries(rows.map((r) => [r.key, Object.fromEntries(idx.phases.map((p) => [p.id, { total: 0, learned: 0, demonstrated: 0, ids: [] }]))]));
  for (const i of idx.seq.list) {
    if (pillar && idx.byId.get(i.id).pillar !== pillar) continue; // a secondary filter: totals then reconcile to that pillar
    const cell = cells[i.layer ?? NO_LAYER]?.[i.phase];
    if (!cell) continue;
    cell.total += 1; cell.ids.push(i.id);
    if (stepsOf(idx, progress, i.id).done[0]) cell.learned += 1;
    if (effectivelyDemonstrated(idx, progress, i.id)) cell.demonstrated += 1;
  }
  const sum = (list) => list.reduce((a, c) => ({ total: a.total + c.total, learned: a.learned + c.learned, demonstrated: a.demonstrated + c.demonstrated }), { total: 0, learned: 0, demonstrated: 0 });
  return {
    rows, cols: idx.phases.map((p) => p.id), cells,
    rowTotals: Object.fromEntries(rows.map((r) => [r.key, sum(Object.values(cells[r.key]))])),
    colTotals: Object.fromEntries(idx.phases.map((p) => [p.id, sum(rows.map((r) => cells[r.key][p.id]))])),
    grand: sum(rows.flatMap((r) => Object.values(cells[r.key]))),
  };
}

// The target rung: what is met and what remains. Counts and a list, not a score: nothing here claims readiness.
// remaining is in the Map order, each with what it needs first.
export function targetRungProgress(idx, progress, rung) {
  const reqs = rungRequirements(idx.competencies, rung);
  const level = new Map(reqs.map((x) => [x.c.id, x.level]));
  const ordered = filterSequence(idx.seq, (i) => level.has(i.id));
  const met = ordered.filter((i) => effectivelyDemonstrated(idx, progress, i.id)).length;
  const checks = progress.ladder?.show?.[rung.id] || {};
  return {
    demonstrated: met, total: ordered.length,
    show: { met: rung.show.filter((s) => checks[textKey(s)]).length, total: rung.show.length },
    remaining: ordered.filter((i) => !effectivelyDemonstrated(idx, progress, i.id)).map((i) => ({ id: i.id, level: level.get(i.id), needs: needsFirst(idx, progress, i.id) })),
  };
}

// ---------- Ladder ----------
// A rung's competencies in the Map order with their layer, optionally only what is new over the rung below (a higher level, or new).
export function ladderList(idx, rung, prev = null, { onlyNew = false } = {}) {
  const level = new Map(rungRequirements(idx.competencies, rung).map((x) => [x.c.id, x.level]));
  const before = new Map(prev ? rungRequirements(idx.competencies, prev).map((x) => [x.c.id, x.level]) : []);
  return filterSequence(idx.seq, (i) => level.has(i.id) && (!onlyNew || (before.get(i.id) || 0) < level.get(i.id)))
    .map((i) => ({ c: idx.byId.get(i.id), level: level.get(i.id), from: before.get(i.id) || 0, layer: i.layer, stage: i.stage }));
}
