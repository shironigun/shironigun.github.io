// The tab view-models (Batch 5a): every list a screen shows for competencies is built here from the ONE sequence (idx.seq), so no
// tab can invent its own order. Pure: no React, no storage. Lists are filters over seq.list (filterSequence), never sorts; the only
// ordering decisions in this file are "which slot is first" and they read the engine's slots, never ids, titles or file order.
import { filterSequence, projectPrereqsInOrder, readyInOrder } from './sequence';
import { effectivelyDemonstrated, needsFirst, nextAction, rank, satisfied, statusOf, stepsOf, textKey } from './logic';
import { rungRequirements } from './ladder';
import { FORMATS, POSITION_NAME, hasSections, platformOf, resourceDone, resourceProgress, unitDoneFor, unitsOfResource } from './model';

// Which parts of the tab migration are merged. The guard test (roadmap-tabs-guard) reads this: once '5c' is listed, no legacy
// ordering site may remain pending. 5b and 5c add their entry in their own PR.
export const MIGRATED = ['5a', '5b', '5c'];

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

// ---------------------------------------------------------------- Batch 5b: resources (map, table, detail) and topic detail
// One first-encounter order (idx.resSeq) feeds the table, the map, Resource detail and Topic detail. Nothing here sorts: rows are
// merged by slot, filters only hide. A row in an unordered slot carries `group` (the same string for every member): the screens
// show those as one "no order among these" block, never as a ranked list, and compare membership as a set.
export const BANDS = ['START', 'PRACTISE', 'DEEPEN', 'REFERENCE'];
const KIND_RANK = { competency: 0, topic: 1, project: 2 };

// -> [{ res, r, kind: 'competency'|'topic'|'project'|'unattached', slot, first, after, usedAgain, comps, phase, group, mapped }]
//   first: { comp, position, section, unit } of the first placement (position may be null: no label, never derived from tier).
//   after: the competency (topic rows) or project (project rows) the resource follows. comps: competencies it belongs to, first then used again.
//   Merge key is (slot, kind): competency placements, then topic-only, then project-only, so a topic-only resource in an unordered
//   slot follows the COMPLETE slot. Project-only rows use their project's unlock slot (-1: before every competency).
const rowsCache = new WeakMap();
export function resourceRows(idx) {
  if (!rowsCache.has(idx)) rowsCache.set(idx, buildRows(idx));
  return rowsCache.get(idx);
}
function buildRows(idx) {
  const rs = idx.resSeq; const mapped = (id) => (idx.resTopics.get(id) || []).length > 0;
  const slotGroup = (slot) => (idx.seq.slots[slot] && !idx.seq.slots[slot].ordered ? `s${slot}` : null);
  const projSlots = idx.projSeq.slots;
  const comp = rs.list.map((x) => ({ res: x.res, kind: 'competency', slot: x.first.slot, first: { comp: x.first.comp, position: x.first.position, section: x.first.section, unit: x.first.unit }, after: null, usedAgain: x.usedAgain,
    comps: [...new Set([x.first.comp, ...x.usedAgain.map((u) => u.comp)])], phase: idx.byId.get(x.first.comp)?.phase ?? null, group: x.tie ? `s${x.first.slot}` : null }));
  const topic = rs.topicOnly.map((x) => ({ res: x.res, kind: 'topic', slot: x.slot, first: null, after: x.after, usedAgain: [], comps: [x.after], phase: idx.byId.get(x.after)?.phase ?? null, group: slotGroup(x.slot) }));
  const project = rs.projectOnly.map((x) => {
    const si = projSlots.findIndex((p) => p.ids.includes(x.after));
    return { res: x.res, kind: 'project', slot: x.unlock, first: null, after: x.after, usedAgain: [], comps: [], phase: idx.projById.get(x.after)?.phase ?? null, group: si >= 0 && !projSlots[si].ordered ? `p${si}` : null };
  });
  const loose = rs.unattached.ids.map((res) => ({ res, kind: 'unattached', slot: Infinity, first: null, after: null, usedAgain: [], comps: [], phase: null, group: 'u' }));
  const lists = [comp, topic, project]; const at = [0, 0, 0]; const out = [];
  for (;;) {
    let pick = -1;
    for (let k = 0; k < 3; k++) {
      const h = lists[k][at[k]]; if (!h) continue;
      const g = pick < 0 ? null : lists[pick][at[pick]];
      if (pick < 0 || h.slot < g.slot || (h.slot === g.slot && KIND_RANK[h.kind] < KIND_RANK[g.kind])) pick = k;
    }
    if (pick < 0) break;
    out.push(lists[pick][at[pick]++]);
  }
  return [...out, ...loose].map((row) => ({ ...row, r: idx.resById.get(row.res), mapped: mapped(row.res) }));
}

// The positions a resource fits, read from the REAL position of its first and every used-again placement (never from tier).
export const fitsBands = (row) => new Set([row.first?.position, ...row.usedAgain.map((u) => u.position)].filter((p) => BANDS.includes(p)));
// The Resources filters, in one place. Filters only HIDE: the result is rows.filter(...), so it is always a subsequence of `rows`, with
// every row keeping its `group`. f = { scope: 'focus'|'phase'|'all', q, platform, format, cost, fits, done }; ctx = { focus, phase, progress }.
// Typing a name or picking a platform means "find these": both look across every phase and ignore the scope.
export function filterResourceRows(rows, f, ctx) {
  const q = (f.q || '').trim().toLowerCase(); const finding = Boolean(q || f.platform);
  return rows.filter((row) => {
    const { r } = row;
    if (!finding && f.scope === 'focus' && !row.comps.some((id) => ctx.focus.includes(id))) return false;
    if (!finding && f.scope === 'phase' && row.phase !== ctx.phase) return false;
    if (f.cost === 'free' && r.cost !== 'free') return false;
    if (f.cost === 'extras' && !(r.cost === 'free' && r.extras)) return false;
    if (f.cost === 'paid' && r.cost !== 'paid') return false;
    if (f.platform && platformOf(r) !== f.platform) return false;
    if (f.format && !FORMATS.find((x) => x.value === f.format).types.includes(r.type)) return false;
    if (f.fits && !fitsBands(row).has(f.fits)) return false;
    if (f.visual && !ctx.visual?.has(row.res)) return false; // at least one visual PLACEMENT (visualResources); the row order is untouched
    if (f.done === 'yes' && !resourceDone(ctx.progress, r)) return false;
    if (f.done === 'no' && resourceDone(ctx.progress, r)) return false;
    if (q && !`${r.title} ${r.provider} ${r.type}`.toLowerCase().includes(q)) return false;
    return true;
  });
}
// The rows the map can draw (they teach a mapped topic), in the same order; and how many the map leaves out.
export const mapRows = (rows) => rows.filter((x) => x.mapped);
export const unmappedCount = (rows) => rows.filter((x) => !x.mapped).length;

// The text for an unordered block in the table and on the map: a title and the members that make the slot.
export function groupNote(idx, group) {
  if (!group) return null;
  if (group[0] === 's') return { title: 'No order among these', note: 'They are first met in competencies that have no order, so none comes before another.', comps: idx.seq.slots[Number(group.slice(1))]?.ids || [] };
  if (group[0] === 'p') return { title: 'No order among these', note: 'They come from projects that unlock together.', comps: [] };
  return { title: 'No order among these', note: 'They are not attached to any competency, topic or project.', comps: [] };
}

// One resource's placements in the Map order: first encounter first, then every other placement in resSeq order.
// -> { kind, after, placements: [{ comp, position, section, unit, first }] }
export function resourcePlacements(idx, id) {
  const e = idx.resSeq.list.find((x) => x.res === id);
  if (e) return { kind: 'competency', after: null, placements: [{ comp: e.first.comp, position: e.first.position, section: e.first.section, unit: e.first.unit, first: true }, ...e.usedAgain.map((u) => ({ ...u, first: false }))] };
  const t = idx.resSeq.topicOnly.find((x) => x.res === id); if (t) return { kind: 'topic', after: t.after, placements: [] };
  const p = idx.resSeq.projectOnly.find((x) => x.res === id); if (p) return { kind: 'project', after: p.after, placements: [] };
  return { kind: 'unattached', after: null, placements: [] };
}
// The Learn line a competency wrote for a placement ("why this resource, here").
export const placementUse = (idx, comp, res, section) => idx.byId.get(comp)?.learn.find((l) => l.res === res && (l.section || null) === (section || null))?.use || null;

// A resource's sections in first-encounter order: by the first placement that names each section (resourcePlacements is already in
// the Map order), then the sections no competency places, in their authored order. A filter over the placements, never a sort.
export function orderedSections(idx, r) {
  if (!hasSections(r)) return [];
  const seen = []; for (const p of resourcePlacements(idx, r.id).placements) if (p.section && !seen.includes(p.section)) seen.push(p.section);
  return [...seen.map((k) => r.sections.find((s) => s.key === k)).filter(Boolean), ...r.sections.filter((s) => !seen.includes(s.key))];
}

// How a placement is described to a learner: a position label and a section TITLE (never the raw key), and the competency's own
// note unless it only repeats the section title. -> { position, section, note }
export function describePlacement(idx, resId, p) {
  const r = idx.resById.get(resId); const section = p.section ? (r?.sections?.find((s) => s.key === p.section)?.title || null) : null;
  const use = placementUse(idx, p.comp, resId, p.section);
  // Said once: a note that is the title, or part of it, is dropped; a note that already contains the title carries it, so the title is dropped.
  const norm = (x) => x.trim().toLowerCase();
  const inTitle = Boolean(use && section && norm(section).includes(norm(use)));
  const inNote = Boolean(use && section && !inTitle && norm(use).includes(norm(section)));
  return { position: p.position ? POSITION_NAME[p.position] : null, section: inNote ? null : section, note: inTitle ? null : use || null };
}
// The one-line form used by the table's "Used again in ..." text.
export const placementLine = (idx, resId, p) => { const d = describePlacement(idx, resId, p); return [p.comp, d.position, d.section].filter(Boolean).join(' · '); };

// "3 of 8": the one reader for table, map and detail. units: one per section (in first-encounter order), or the resource itself.
export function resourceUnits(idx, progress, r) {
  const p = resourceProgress(progress, r);
  const titled = hasSections(r) ? orderedSections(idx, r).map((s) => ({ unit: `${r.id}#${s.key}`, title: s.title })) : unitsOfResource(r).map((unit) => ({ unit, title: r.title }));
  const units = titled.map((x) => ({ ...x, done: unitDoneFor(progress, x.unit, r) }));
  return { done: p.done, total: p.total, units };
}

// Topic detail: same-title topics in other competencies, in the Map order. The cap never cuts inside an unordered slot.
export function elsewhereTopics(idx, topicId, cap = 8) {
  const t = idx.topicById.get(topicId); const same = [...idx.topicById.values()].filter((x) => x.id !== topicId && x.t.toLowerCase() === t.t.toLowerCase());
  const out = []; let shown = 0;
  for (const slot of idx.seq.slots) {
    const here = same.filter((x) => slot.ids.includes(x.comp));
    if (!here.length) continue;
    if (shown >= cap) break;
    out.push(...here); shown += here.length;
  }
  return { shown: out, more: same.length - out.length };
}

// Topic detail: a topic's resources (with the section that covers it), ordered by the resource sequence index; the same resource in
// several sections keeps each placement, in the order the topic lists them.
export function topicResources(idx, topic) {
  const res = (topic.resolvedRes || []).filter((x) => idx.resById.has(x.id));
  const out = [];
  for (const row of resourceRows(idx)) for (const x of res) if (x.id === row.res) out.push({ ...x, r: row.r });
  return out;
}

// ---------------------------------------------------------------- Batch 5c: projects and challenges
// The project panel's lists, each in the order a learner meets them. required = the prerequisites (the same list needsFirst reads),
// competency lists follow the Map order (ids the sequence does not know stay at the end), unlocks follow the project order.
const inSeqThenRest = (idx, ids) => { const known = inOrder(idx, ids); return [...known, ...ids.filter((x) => !known.includes(x))]; };
export function projectLists(idx, p) {
  const unlocks = idx.projSeq.slots.flatMap((s) => s.ids).filter((x) => idx.projById.get(x).prereqs.includes(p.id));
  return { required: projectPrereqsInOrder(idx.seq, idx.projSeq, p), preparation: inSeqThenRest(idx, p.recommended || []), demonstrates: inSeqThenRest(idx, p.competencies || []), unlocks };
}

// Major projects of a phase on the Map spine, in the project order, each with the competency slot it follows.
// -> [{ id, unlock }] (unlock is the project's unlock slot, -1 when it needs no competency).
export function mapProjects(idx, phaseId, keep = () => true) {
  return idx.projSeq.slots.flatMap((s) => s.ids).map((id) => idx.projById.get(id)).filter((p) => p.kind !== 'mini' && p.phase === phaseId && keep(p)).map((p) => ({ id: p.id, unlock: idx.projSeq.unlockOf.get(p.id) }));
}

// ---------------------------------------------------------------- Batch 7b: visual placements
// The visual flag belongs to a PLACEMENT (a competency's learn entry), not to a resource. A resource is "visual" for the Resources
// filter when at least one of its placements is flagged. Nothing is added to the data; the set is derived and cached per index.
const visualCache = new WeakMap();
export function visualResources(idx) {
  if (!visualCache.has(idx)) {
    const s = new Set();
    for (const c of idx.competencies) for (const l of c.learn) if (l.visual) s.add(l.res);
    visualCache.set(idx, s);
  }
  return visualCache.get(idx);
}

// The Topic panel's "Visual" group (G-7B-VISUAL, Rule A, ruled 16 Dec 2026). For a topic and a resource: if the topic's competency has a
// learn line for the resource, that line's own visual flag decides (false means not visual, whatever other competencies say). Only when
// the competency has no line for it (a resource a topic names that its competency does not place) does the resource count as visual
// when any placement anywhere is. The resource-level `visual` flag is no longer read. This keeps the panel row badge placement-specific
// and the Resources filter (visualResources) global; no curriculum flag is touched.
export function topicShowsVisual(idx, topic, resId) {
  const lines = (idx.byId.get(topic.comp)?.learn || []).filter((l) => l.res === resId);
  return lines.length ? lines.some((l) => l.visual) : visualResources(idx).has(resId);
}
