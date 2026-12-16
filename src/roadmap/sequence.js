// The sequence engine (Batch 3): one shared order for competencies, resources and projects. Pure: no React, no I/O, no progress.
// Nothing in src/ calls it yet (the tabs move onto it in Batch 5). docs/roadmap-plan/batch-3/design.md has the rules and the rulings.
//
// Rules: HARD prerequisites (c.prereqs) always win; then phase; then the reviewed rank within a phase. Layer is carried as data
// (stage, parallel marker) and checked, never a sort key. Recommended links have no effect. There is no A-Z, id, dependents or
// file-order fallback: items with no defensible order come out as one UNORDERED slot (ordered:false), whose members are a set.
import { unitId } from './model.js';

const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const ranked = (c) => Number.isInteger(c.rank);
// The competencies that intentionally have no layer and no rank (the ladder's leadership competencies, merged in at runtime).
export const UNRANKED_ACCOUNTED = ['LD-01', 'LD-02', 'LD-03'];

// ---------- competencies ----------
// -> { slots: [{ index, ids, ordered }], list: [item], byId, indexOf(id), unplaced }.
// A slot is one place in the sequence. Ranked competencies each get their own ordered slot; items that tie get one unordered slot.
// `list` is the flat items in slot order; the order inside an unordered slot is NOT meaningful (compare those as sets).
export function competencyOrder(cur, layers = []) {
  const comps = cur.competencies; const known = new Set(comps.map((c) => c.id));
  const hard = new Map(comps.map((c) => [c.id, (c.prereqs || []).filter((p) => known.has(p))]));
  const pg = new Map(layers.map((l) => [l.id, l.parallelGroup ?? null]));
  const placed = new Set(); const slots = []; let left = comps.slice();
  const key = (c) => [c.phase, ranked(c) ? c.rank : Infinity];
  const cmp = (a, b) => a[0] - b[0] || (a[1] === b[1] ? 0 : a[1] < b[1] ? -1 : 1);
  while (left.length) {
    const ready = left.filter((c) => hard.get(c.id).every((p) => placed.has(p)));
    if (!ready.length) break; // a cycle: conflictCheck reports it; the rest stays unplaced
    let best = key(ready[0]); for (const c of ready) if (cmp(key(c), best) < 0) best = key(c);
    const members = ready.filter((c) => cmp(key(c), best) === 0);
    slots.push({ index: slots.length, ids: members.map((c) => c.id), ordered: members.length === 1 });
    for (const c of members) placed.add(c.id);
    left = left.filter((c) => !placed.has(c.id));
  }
  const slotOf = new Map(); slots.forEach((s) => s.ids.forEach((id) => slotOf.set(id, s.index)));
  const byId = new Map(); const list = [];
  for (const s of slots) for (const id of s.ids) {
    const c = comps.find((x) => x.id === id);
    const item = {
      id, slot: s.index, phase: c.phase, layer: Number.isInteger(c.layer) ? c.layer : null, rank: ranked(c) ? c.rank : null,
      stage: { phase: c.phase, layer: Number.isInteger(c.layer) ? c.layer : null, parallelGroup: pg.get(c.layer) ?? null },
      rankReason: isStr(c.rankReason) ? c.rankReason : null, // never invented: null where none is written
      hardPrereqs: hard.get(id).slice().sort((a, b) => slotOf.get(a) - slotOf.get(b)), // by slot only; same-slot ties are barred by PO-NEEDS-TIES
      group: s.ordered ? null : `g${s.index}`,
    };
    byId.set(id, item); list.push(item);
  }
  return { slots, list, byId, indexOf: (id) => slotOf.get(id), unplaced: left.map((c) => c.id) };
}

// The one source for "Needs X first": a competency's direct HARD prerequisites, in sequence order.
export const prereqsInOrder = (seq, id) => seq.byId.get(id)?.hardPrereqs || [];

// Every slot that holds at least one ready competency, in sequence order: undone, with all direct HARD prerequisites met.
// isDone says a competency is finished; isMet says a prerequisite counts (default: the same test). They differ in the app: a
// prerequisite is met at exercise-done, but a competency is finished only when Demonstrated. Returns [{ index, ids, ordered }];
// the ids of an unordered slot are a set (their array order carries no preference). isDone and isMet are injected.
export function readyInOrder(seq, isDone, isMet = isDone) {
  const out = [];
  for (const s of seq.slots) {
    const ids = s.ids.filter((id) => !isDone(id) && seq.byId.get(id).hardPrereqs.every(isMet));
    if (ids.length) out.push({ index: s.index, ids, ordered: s.ordered });
  }
  return out;
}

// The next place to work: the first slot holding an undone, ready competency.
// Returns { ids, ordered } (one id in an ordered slot; every ready member of an unordered slot) or null.
export function nextReady(seq, isDone, isMet = isDone) {
  const [first] = readyInOrder(seq, isDone, isMet);
  return first ? { ids: first.ids, ordered: first.ordered } : null;
}

// A view of the sequence: the matching items in sequence order, never re-sorted. pullIn(item) true makes a matched item's
// HARD prerequisites (transitively) join the view at their real position (so a pillar view keeps foundations where they belong).
export function filterSequence(seq, pred, { pullIn } = {}) {
  const keep = new Set(seq.list.filter(pred).map((i) => i.id));
  if (pullIn) {
    const visit = (id) => { for (const p of seq.byId.get(id).hardPrereqs) if (!keep.has(p) && pullIn(seq.byId.get(p))) { keep.add(p); visit(p); } };
    [...keep].forEach(visit);
  }
  return seq.list.filter((i) => keep.has(i.id));
}

// ---------- projects ----------
// A project sits at its unlock point: the slot of its latest HARD prerequisite (a project prerequisite counts at that project's unlock).
// -> { unlockOf: Map(id -> slot index, -1 when it needs nothing), slots: [{ ids, unlock, ordered }] }; projects that share an unlock
// point, project level and phase are one unordered slot.
export function projectOrder(cur, seq) {
  const byId = new Map(cur.projects.map((p) => [p.id, p])); const unlockOf = new Map(); const levelOf = new Map();
  const walk = (id, trail = new Set()) => {
    if (unlockOf.has(id)) return;
    if (trail.has(id)) return;
    trail.add(id); let u = -1; let lv = 0;
    for (const q of byId.get(id).prereqs || []) {
      if (byId.has(q)) { walk(q, trail); u = Math.max(u, unlockOf.get(q) ?? -1); lv = Math.max(lv, (levelOf.get(q) ?? 0) + 1); } else u = Math.max(u, seq.indexOf(q) ?? -1);
    }
    trail.delete(id); unlockOf.set(id, u); levelOf.set(id, lv);
  };
  cur.projects.forEach((p) => walk(p.id));
  const groups = new Map();
  for (const p of cur.projects) { const k = `${unlockOf.get(p.id)}|${levelOf.get(p.id)}|${p.phase}`; (groups.get(k) || groups.set(k, { unlock: unlockOf.get(p.id), level: levelOf.get(p.id), phase: p.phase, ids: [] }).get(k)).ids.push(p.id); }
  const slots = [...groups.values()].sort((a, b) => a.unlock - b.unlock || a.level - b.level || a.phase - b.phase).map((g) => ({ ids: g.ids, unlock: g.unlock, ordered: g.ids.length === 1 }));
  return { unlockOf, slots };
}

// ---------- challenges, and the one order for projects and challenges (Batch 5c) ----------
// A challenge is anchored at the LATEST of its bestAfter anchors: a competency at its slot, or a project at its unlock slot (and
// after that project). Challenges never gate or count; this only says where a learner meets them.
// -> { slots: [{ ids, anchor, ordered }], anchorOf: Map(id -> { slot, project } | null) }. Challenges with the same anchor are one
// unordered slot (compare them as a set); a challenge with no resolvable anchor goes in a trailing unordered slot.
export function challengeOrder(cur, seq, projSeq) {
  const anchorOf = new Map();
  for (const c of cur.challenges || []) {
    let best = null;
    for (const id of c.bestAfter || []) {
      const s = seq.indexOf(id);
      const a = s !== undefined ? { slot: s, project: false } : projSeq.unlockOf.has(id) ? { slot: projSeq.unlockOf.get(id), project: true } : null;
      if (a && (!best || a.slot > best.slot || (a.slot === best.slot && a.project && !best.project))) best = a;
    }
    anchorOf.set(c.id, best);
  }
  const groups = new Map();
  for (const c of cur.challenges || []) {
    const a = anchorOf.get(c.id); const k = a ? `${a.slot}|${a.project ? 1 : 0}` : 'none';
    (groups.get(k) || groups.set(k, { anchor: a, ids: [] }).get(k)).ids.push(c.id);
  }
  const key = (g) => (g.anchor ? [g.anchor.slot, g.anchor.project ? 1 : 0] : [Infinity, 0]);
  const slots = [...groups.values()].sort((a, b) => key(a)[0] - key(b)[0] || key(a)[1] - key(b)[1]).map((g) => ({ ids: g.ids, anchor: g.anchor, ordered: g.ids.length === 1 }));
  return { slots, anchorOf };
}

// The ONE order for projects, mini-projects and challenges (the Projects line, board and keyboard all read it). Key: the item's
// phase, then its anchor slot (a project's unlock slot, a challenge's anchor), then project before a competency-anchored challenge
// before a project-anchored one. Items with the same key tie: they share a `group` and mean no order among themselves.
// -> { list: [{ id, kind: 'major'|'mini'|'challenge', phase, group }], rankOf(id) }. Never reads ids or array order as meaning.
export function practicalOrder(cur, seq, projSeq) {
  const co = challengeOrder(cur, seq, projSeq);
  const slotOfProject = new Map(); projSeq.slots.forEach((sl, i) => sl.ids.forEach((id) => slotOfProject.set(id, i)));
  const items = [
    ...cur.projects.map((p) => ({ id: p.id, kind: p.kind === 'mini' ? 'mini' : 'major', phase: p.phase, key: [p.phase, projSeq.unlockOf.get(p.id) ?? -1, 0, slotOfProject.get(p.id) ?? 0] })),
    ...(cur.challenges || []).map((c) => { const a = co.anchorOf.get(c.id); return { id: c.id, kind: 'challenge', phase: c.phase, key: [c.phase, a ? a.slot : Infinity, a?.project ? 2 : 1, 0] }; }),
  ];
  const cmp = (a, b) => { for (let i = 0; i < 4; i++) if (a.key[i] !== b.key[i]) return a.key[i] < b.key[i] ? -1 : 1; return 0; };
  const sorted = items.slice().sort(cmp);
  let g = 0; const list = [];
  for (let i = 0; i < sorted.length;) {
    let j = i + 1; while (j < sorted.length && cmp(sorted[i], sorted[j]) === 0) j++;
    const group = j - i > 1 ? `t${g++}` : null;
    for (let k = i; k < j; k++) list.push({ id: sorted[k].id, kind: sorted[k].kind, phase: sorted[k].phase, group });
    i = j;
  }
  const rank = new Map(list.map((x, i) => [x.id, i]));
  return { list, rankOf: (id) => rank.get(id) };
}

// A project's prerequisites in the order a learner meets them: competencies by their place in the sequence, projects by their unlock
// slot, a project after a competency at the same slot. An unknown id (a data error) stays, last. The ONE list behind needsFirst.
export function projectPrereqsInOrder(seq, projSeq, project) {
  // Slot, then kind (competency before project), and nothing else. Two prerequisites of the same kind in one slot have NO order; real data
  // must not contain that (PO-NEEDS-TIES blocks it until a grouped Needs display exists).
  const key = (id) => (seq.indexOf(id) !== undefined ? [seq.indexOf(id), 0] : projSeq.unlockOf.has(id) ? [projSeq.unlockOf.get(id), 1] : [Infinity, 2]);
  const cmp = (a, b) => { const x = key(a); const y = key(b); return x[0] - y[0] || x[1] - y[1]; };
  return (project.prereqs || []).slice().sort(cmp);
}

// ---------- resources ----------
// First-encounter order. A resource appears once, where a learner first meets it: its earliest placement in the shared sequence.
// Later placements are usedAgain (with their section). Resources used only by topics follow their first competency; only by a
// project, at the project's unlock point; the rest are unattached (an unordered set). Classification uses the same use model as
// model.js unitsOf/useIds: Learn placements, then topic trees, then project sources matched to the catalogue by URL.
// Position bands in learning order; a placement with no position sorts after REFERENCE.
export const POSITION_BAND = { START: 0, PRACTISE: 1, DEEPEN: 2, REFERENCE: 3 };
const band = (p) => POSITION_BAND[p.position] ?? 4;
// Inside one competency: position band, then the explicit `order`. The one comparator for Learn lists and Learn units.
export const byBandOrder = (a, b) => band(a) - band(b) || a.order - b.order;
const byPlace = (a, b) => a.slot - b.slot || band(a) - band(b) || a.order - b.order;

export function resourceOrder(cur, seq) {
  const known = new Set(cur.resources.map((r) => r.id)); const byUrl = new Map(cur.resources.map((r) => [r.url, r.id]));
  const comps = cur.competencies.filter((c) => seq.indexOf(c.id) !== undefined).sort((a, b) => seq.indexOf(a.id) - seq.indexOf(b.id));
  const placements = new Map();
  for (const c of comps) (c.learn || []).forEach((l, i) => {
    if (!known.has(l.res)) return;
    (placements.get(l.res) || placements.set(l.res, []).get(l.res)).push({ comp: c.id, slot: seq.indexOf(c.id), order: l.order ?? i + 1, position: l.position ?? null, section: l.section || null, unit: unitId(l) });
  });
  const list = [];
  for (const [res, ps] of placements) {
    ps.sort(byPlace);
    const [first, ...rest] = ps;
    list.push({ res, placement: 'competency', first, usedAgain: rest.map(({ comp, position, section, unit }) => ({ comp, position, section, unit })), tie: !seq.slots[first.slot].ordered }); // tie: first met in an unordered slot, so its place among that slot's resources is not meaningful
  }
  list.sort((a, b) => byPlace(a.first, b.first));
  const taken = new Set(placements.keys());
  const topicOnly = [];
  for (const c of comps) {
    const walk = (tree) => { for (const n of tree || []) { for (const r of n.res || []) { const id = r.id || r; if (known.has(id) && !taken.has(id)) { taken.add(id); topicOnly.push({ res: id, after: c.id, slot: seq.indexOf(c.id), placement: 'topic' }); } } walk(n.kids); } };
    walk(c.tree);
  }
  const po = projectOrder(cur, seq); const projectOnly = [];
  for (const slot of po.slots) for (const pid of slot.ids) for (const u of cur.projects.find((p) => p.id === pid).sources || []) {
    const id = byUrl.get(u); if (id && !taken.has(id)) { taken.add(id); projectOnly.push({ res: id, after: pid, unlock: po.unlockOf.get(pid), placement: 'project' }); }
  }
  const unattached = { ordered: false, ids: cur.resources.map((r) => r.id).filter((id) => !taken.has(id)) };
  return { list, topicOnly, projectOnly, unattached };
}

// ---------- conflicts ----------
// -> [{ code, severity: 'error' | 'warning', subject, problem }]. Never repairs data and never invents a rank reason.
// ctx.prereq is prerequisites.json (for the recorded cross-layer exceptions); ctx.layers is evidence.layers.
export function conflictCheck(cur, ctx = {}) {
  const out = []; const add = (code, severity, subject, problem) => out.push({ code, severity, subject, problem });
  const comps = cur.competencies; const by = new Map(comps.map((c) => [c.id, c]));
  const exc = new Map((ctx.prereq?.records || []).filter((r) => r.exception && isStr(r.exception.rationale) && isStr(r.exception.acceptedBy)).map((r) => [r.id, r]));
  const links = []; for (const c of comps) for (const p of c.prereqs || []) if (by.has(p)) links.push([p, c.id]);
  // C-CYCLE: a loop of HARD links (a self-link is a loop).
  const state = new Map(); const seen = new Set();
  const dfs = (id, trail) => {
    if (state.get(id) === 2) return;
    if (state.get(id) === 1) { const loop = trail.slice(trail.indexOf(id)).concat(id); const k = [...new Set(loop)].sort().join(','); if (!seen.has(k)) { seen.add(k); add('C-CYCLE', 'error', loop.join(' > '), 'HARD prerequisites form a loop'); } return; }
    state.set(id, 1); for (const p of by.get(id).prereqs || []) if (by.has(p)) dfs(p, [...trail, id]); state.set(id, 2);
  };
  comps.forEach((c) => dfs(c.id, []));
  for (const [a, b] of links) {
    const x = by.get(a); const y = by.get(b); const id = `${a}>${b}`;
    if (x.phase > y.phase) add('C-PHASE', 'error', id, `the prerequisite is in phase ${x.phase}, after phase ${y.phase}`);
    else if (x.phase === y.phase && ranked(x) && ranked(y) && x.rank >= y.rank) add('C-RANK', 'error', id, `HARD link against the reviewed order (rank ${x.rank} is not before rank ${y.rank} in phase ${x.phase})`);
    if (Number.isInteger(x.layer) && Number.isInteger(y.layer) && x.layer > y.layer && !exc.has(id)) add('C-LAYER', 'error', id, `layer ${x.layer} is required by layer ${y.layer} with no valid exception (rationale and acceptedBy)`);
  }
  const ranks = new Map();
  for (const c of comps) if (ranked(c)) { const k = `${c.phase}:${c.rank}`; if (ranks.has(k)) add('C-RANK-DUP', 'error', c.id, `rank ${c.rank} is also used by ${ranks.get(k)} in phase ${c.phase}`); ranks.set(k, c.id); }
  for (const c of comps) {
    const accounted = UNRANKED_ACCOUNTED.includes(c.id);
    if (!ranked(c) && !accounted) add('C-NO-RANK', 'warning', c.id, 'no rank, and not one of the accounted-for unranked competencies');
    if (!Number.isInteger(c.layer) && !accounted) add('C-NO-LAYER', 'warning', c.id, 'no layer, and not one of the accounted-for competencies');
  }
  for (const p of cur.projects || []) {
    const need = (p.prereqs || []).filter((q) => by.has(q)).map((q) => by.get(q).phase);
    if (need.some((ph) => ph > p.phase)) add('C-PROJECT', 'error', p.id, `needs a competency from a later phase than its own phase ${p.phase}`);
  }
  return out;
}
