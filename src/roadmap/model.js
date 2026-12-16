// The learning-unit model (Batch 1: nothing in the app reads it yet) and the pure validators for the new data files.
// No I/O and no React: scripts/roadmap-model-check.mjs reads the files, calls these and prints the problems.

// A unit is one thing a learner can finish: a whole resource (its id) or one authored section of it (id#sectionKey).
export const UNIT_ID = /^[a-z0-9][a-z0-9._-]*(#[a-z0-9]+(-[a-z0-9]+)*)?$/;
export const SECTION_KEY = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const POSITIONS = ['START', 'PRACTISE', 'DEEPEN', 'REFERENCE'];
export const unitId = (l) => (l.section ? `${l.res}#${l.section}` : l.res);

// A whole-resource tick never completes a section, and nothing else is consulted: progress.resources is ignored on purpose.
export const unitDone = (progress, unit) => progress?.units?.[unit] === true;

import { byBandOrder } from './sequence.js'; // a cycle with sequence.js (it imports unitId); both only use the other inside functions

// ---------- completion (Batch 4): the ONE place that reads or writes a resource tick ----------
// Screens and logic never touch progress.resources: they use these. A unit is done when progress.units says so; the only other
// way is the legacy whole-resource tick of a resource that has NO sections (its single unit). A legacy tick on a sectioned
// resource completes nothing: it stays in progress.resources, unread, and is only reported by legacyWholeTick.
export const hasSections = (r) => Array.isArray(r?.sections) && r.sections.length > 0;
export const unitsOfResource = (r) => (hasSections(r) ? r.sections.map((s) => `${r.id}#${s.key}`) : [r.id]);
export function unitDoneFor(progress, unit, r) {
  if (unitDone(progress, unit)) return true;
  return !unit.includes('#') && !hasSections(r) && progress?.resources?.[unit] === true;
}
export const resourceProgress = (progress, r) => { const us = unitsOfResource(r); return { done: us.filter((u) => unitDoneFor(progress, u, r)).length, total: us.length }; };
export const resourceDone = (progress, r) => { const p = resourceProgress(progress, r); return p.total > 0 && p.done === p.total; };
// An old whole-resource tick on a resource that is now sectioned: reported to the learner, never counted.
export const legacyWholeTick = (progress, r) => hasSections(r) && progress?.resources?.[r.id] === true;
// Tick or untick one unit in a progress draft. Un-ticking a non-sectioned unit also clears its legacy tick so the box really clears.
export function setUnitTick(draft, unit, r, on) {
  draft.units ||= {};
  if (on) { draft.units[unit] = true; return; }
  delete draft.units[unit];
  if (!unit.includes('#') && !hasSections(r) && draft.resources) delete draft.resources[unit];
}
// What a placement counts as inside ITS competency. Entries from before Batch 2 (the ladder's) have no position: only core counts, as before.
export const placementPosition = (l) => l.position ?? (l.tier === 'core' ? 'START' : null);
// The units a competency's Learn step needs: its START and PRACTISE placements, each unit once, ordered START first then PRACTISE,
// each by `order` (sequence.js byBandOrder; never array order). DEEPEN and REFERENCE never count.
export function learnUnitsOf(comp) {
  const entries = (comp.learn || []).map((l, i) => ({ unit: unitId(l), res: l.res, position: placementPosition(l), order: l.order ?? i + 1 }))
    .filter((u) => u.position === 'START' || u.position === 'PRACTISE').sort(byBandOrder);
  const seen = new Set();
  return entries.filter((u) => (seen.has(u.unit) ? false : seen.add(u.unit))).map(({ unit, res, position }) => ({ unit, res, position }));
}
// Where a placement is shown on the Learn tab. Entries from before Batch 2 (the ladder's) have no position: core is START, reference is
// REFERENCE, anything else is DEEPEN (shown, never counted, as in learnUnitsOf).
export const displayPosition = (l) => l.position ?? (l.tier === 'core' ? 'START' : l.tier === 'reference' ? 'REFERENCE' : 'DEEPEN');
// The Learn tab's groups: START, PRACTISE, DEEPEN, REFERENCE in that order, each sorted by `order`. A visual marker is a flag on the
// entry (`visual`), never a group of its own.
export function learnGroups(comp) {
  const entries = (comp.learn || []).map((l, i) => ({ l, position: displayPosition(l), order: l.order ?? i + 1 })).sort(byBandOrder);
  const out = [];
  for (const e of entries) { const g = out[out.length - 1]; if (g && g.position === e.position) g.items.push(e.l); else out.push({ position: e.position, items: [e.l] }); }
  return out;
}

const walkRes = (tree, fn) => { for (const n of tree || []) { (n.res || []).forEach((r) => fn(r.id || r)); walkRes(n.kids, fn); } };

// Resource ids used by a topic tree or by a project (project sources are URLs, matched to the catalogue by URL).
export function useIds(c) {
  const topic = new Set(), project = new Set(); const byUrl = new Map(c.resources.map((r) => [r.url, r.id]));
  for (const comp of c.competencies) walkRes(comp.tree, (id) => topic.add(id));
  for (const p of c.projects) for (const u of p.sources || []) if (byUrl.has(u)) project.add(byUrl.get(u));
  return { topic, project };
}

// Unique units of a curriculum (never placements): placed in a Learn entry (active), used only by a topic or a project
// (supplementary), or retired under an approved decision. retiredIds: resource ids retired by such a decision.
export function unitsOf(c, retiredIds = new Set()) {
  const ids = new Set(c.resources.map((r) => r.id));
  const active = new Map(), supplementary = new Map(), retired = new Map();
  for (const comp of c.competencies) for (const l of comp.learn || []) {
    const u = unitId(l); const e = active.get(u) || { resourceId: l.res, sectionKey: l.section || null, placedBy: new Set() };
    e.placedBy.add(comp.id); active.set(u, e);
  }
  const placed = new Set([...active.values()].map((e) => e.resourceId));
  const use = (id, how) => {
    if (placed.has(id) || !ids.has(id)) return;
    const e = supplementary.get(id) || { resourceId: id, sectionKey: null, via: new Set() }; e.via.add(how); supplementary.set(id, e);
  };
  const used = useIds(c);
  used.topic.forEach((id) => use(id, 'topic')); used.project.forEach((id) => use(id, 'project'));
  for (const id of retiredIds) {
    if (!ids.has(id)) continue;
    retired.set(id, { reason: 'approved decision' }); supplementary.delete(id);
    for (const [k, e] of active) if (e.resourceId === id) active.delete(k);
  }
  return { active, supplementary, retired };
}

// One class per resource id. Precedence: RETIRED, then ACTIVE, then SUPPLEMENTARY, else UNREFERENCED.
export function partition(ids, { active = new Set(), supplementary = new Set(), retired = new Set() }) {
  const out = { ACTIVE: [], SUPPLEMENTARY: [], RETIRED: [], UNREFERENCED: [] };
  for (const id of ids) out[retired.has(id) ? 'RETIRED' : active.has(id) ? 'ACTIVE' : supplementary.has(id) ? 'SUPPLEMENTARY' : 'UNREFERENCED'].push(id);
  for (const k in out) out[k].sort();
  return out;
}
export const resourceSets = (u) => ({ active: new Set([...u.active.values()].map((e) => e.resourceId)), supplementary: new Set(u.supplementary.keys()), retired: new Set(u.retired.keys()) });
export const currentPartition = (c, retiredIds) => partition(c.resources.map((r) => r.id), resourceSets(unitsOf(c, retiredIds)));

export const E = (id, file, subject, problem, fix) => ({ id, file, subject, problem, fix });
export const fmtProblem = (e) => `model[${e.id}] ${e.file}: ${e.subject}: ${e.problem}. Fix: ${e.fix}`;
export const FILES = { prereq: 'src/content/roadmap/prerequisites.json', evidence: 'src/content/roadmap/evidence.json', lock: 'src/content/roadmap/unit-keys.lock.json', cur: 'src/content/roadmap/curriculum.json' };
const isStr = (v) => typeof v === 'string' && v.trim() !== '';
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// ---------- V-DUP ----------
export function vDup({ cur, prereq, evidence }) {
  const out = []; const seen = (list, key, file, what) => { const s = new Set(); for (const x of list) { const k = key(x); if (s.has(k)) out.push(E('V-DUP', file, k, `duplicate ${what}`, `remove or rename one ${what}`)); s.add(k); } };
  seen(cur.resources, (r) => r.id, FILES.cur, 'resource id');
  seen(cur.competencies, (c) => c.id, FILES.cur, 'competency id');
  seen(prereq?.records || [], (r) => r.id, FILES.prereq, 'prerequisite record id');
  seen(evidence?.decisions || [], (d) => d.id, FILES.evidence, 'decision id');
  seen(evidence?.sources || [], (s) => s.id, FILES.evidence, 'source id');
  for (const c of cur.competencies) seen(c.learn || [], (l) => `${c.id}:${unitId(l)}`, FILES.cur, 'placement (competency, unit)');
  return out;
}

// ---------- optional fields the later batches populate ----------
export function optionalFieldErrors(cur) {
  const out = []; const bad = (subject, problem) => out.push(E('V-SCHEMA', FILES.cur, subject, problem, 'follow the field contract in the Batch 1 proposal, section 3'));
  for (const r of cur.resources) if ('sections' in r) {
    if (!Array.isArray(r.sections) || !r.sections.length) { bad(r.id, 'sections must be a non-empty list'); continue; }
    const keys = new Set();
    for (const s of r.sections) {
      if (!s || !SECTION_KEY.test(s.key || '') || s.key.length > 40) bad(r.id, `invalid section key ${JSON.stringify(s?.key)}`);
      else if (keys.has(s.key)) bad(r.id, `duplicate section key ${s.key}`); else keys.add(s.key);
      if (!isStr(s?.title)) bad(r.id, `section ${s?.key} has no title`);
      if (s && 'url' in s && !(typeof s.url === 'string' && /^https:\/\/[^\s]+$/.test(s.url))) bad(r.id, `section ${s.key} url must be an https address`);
    }
  }
  for (const c of cur.competencies) {
    for (const l of c.learn || []) {
      if ('section' in l && !SECTION_KEY.test(l.section)) bad(`${c.id}:${l.res}`, 'invalid section');
      if ('position' in l && !POSITIONS.includes(l.position)) bad(`${c.id}:${l.res}`, `invalid position ${l.position}`);
      if ('order' in l && !(Number.isInteger(l.order) && l.order > 0)) bad(`${c.id}:${l.res}`, 'order must be a positive integer');
      if ('visual' in l && typeof l.visual !== 'boolean') bad(`${c.id}:${l.res}`, 'visual must be true or false');
      for (const k of ['scope', 'purpose', 'note']) if (k in l && !isStr(l[k])) bad(`${c.id}:${l.res}`, `${k} must be non-empty text`);
    }
    if ('layer' in c && !(Number.isInteger(c.layer) && c.layer >= 1 && c.layer <= 4)) bad(c.id, 'layer must be 1 to 4');
    if ('rank' in c && !(Number.isInteger(c.rank) && c.rank > 0)) bad(c.id, 'rank must be a positive integer');
    if ('visualDecision' in c && !isStr(c.visualDecision)) bad(c.id, 'visualDecision must be a decision id');
  }
  return out;
}

// ---------- V-REF ----------
export function subjectResolves(s, { cur, prereq, evidence }) {
  const projects = new Set((cur.projects || []).map((p) => p.id)), gone = new Set(evidence?.meta?.retiredResourceIds || []);
  const comps = new Set(cur.competencies.map((c) => c.id)), res = new Set(cur.resources.map((r) => r.id)), pairs = new Set((prereq?.records || []).map((r) => r.id));
  return s.split(',').every((x) => x === 'roadmap' || comps.has(x) || res.has(x) || pairs.has(x) || projects.has(x) || gone.has(x) || /^(phase|layer):\d$/.test(x));
}
export function vRef({ cur, prereq, evidence }) {
  const out = []; const bad = (file, subject, problem, fix) => out.push(E('V-REF', file, subject, problem, fix));
  const res = new Map(cur.resources.map((r) => [r.id, r]));
  for (const c of cur.competencies) {
    for (const l of c.learn || []) {
      const r = res.get(l.res);
      if (!r) { bad(FILES.cur, `${c.id}`, `learn resource ${l.res} does not exist`, 'use a catalogue id'); continue; }
      if (l.free && !res.has(l.free)) bad(FILES.cur, c.id, `free alternative ${l.free} does not exist`, 'use a catalogue id');
      if (l.section && !(r.sections || []).some((s) => s.key === l.section)) bad(FILES.cur, `${c.id}:${l.res}`, `section ${l.section} is not a section of the resource`, 'add the section to the resource or fix the key');
      if (!l.section && (r.sections || []).length) bad(FILES.cur, `${c.id}:${l.res}`, 'a sectioned resource has a whole-resource learn entry', 'place one of its sections');
    }
    walkRes(c.tree, (id) => { if (!res.has(id)) bad(FILES.cur, c.id, `topic resource ${id} does not exist`, 'use a catalogue id'); });
  }
  const decs = new Map((evidence?.decisions || []).map((d) => [d.id, d]));
  const srcs = new Set((evidence?.sources || []).map((s) => s.id));
  const phases = new Set((cur.phases || []).map((p) => p.id));
  for (const c of cur.competencies) {
    if ('visualDecision' in c && decs.get(c.visualDecision)?.kind !== 'visual-not-applicable') bad(FILES.cur, c.id, `visualDecision ${c.visualDecision} is not a visual-not-applicable decision`, 'point it at one');
    if ('layer' in c && !(evidence?.layers || []).some((l) => l.id === c.layer)) bad(FILES.cur, c.id, `layer ${c.layer} has no record in evidence.json`, 'add the layer record');
  }
  for (const r of prereq?.records || []) {
    if (r.decision && !decs.has(r.decision)) bad(FILES.prereq, r.id, `decision ${r.decision} does not exist`, 'use a DEC id from evidence.json');
    if (r.exception && 'ownerAcceptance' in r.exception) bad(FILES.prereq, r.id, 'legacy field ownerAcceptance (renamed acceptedBy in Batch 2)', 'use acceptedBy; migrateLegacyException renames it');
    const ab = r.exception?.acceptedBy; const d = ab && decs.get(ab);
    if (ab && !d) bad(FILES.prereq, r.id, `acceptedBy ${ab} does not exist`, 'use a DEC id');
    else if (d && !(d.basis === 'owner-decision' || (d.basis === 'delegated-decision' && d.kind === 'link-decision'))) bad(FILES.prereq, r.id, `acceptedBy ${ab} is neither an owner-decision nor a delegated link-decision`, 'record the decision first');
  }
  for (const d of evidence?.decisions || []) {
    for (const s of d.evidence || []) if (!srcs.has(s)) bad(FILES.evidence, d.id, `evidence ${s} is not a source`, 'use an SRC id');
    if (!subjectResolves(d.subject, { cur, prereq, evidence })) bad(FILES.evidence, d.id, `subject ${d.subject} does not resolve`, 'use a competency, resource or pair id');
  }
  for (const p of evidence?.phases || []) {
    if (!phases.has(p.id)) bad(FILES.evidence, `phase ${p.id}`, 'not a phase of curriculum.json', 'use an existing phase id');
    for (const s of p.evidence || []) if (!srcs.has(s)) bad(FILES.evidence, `phase ${p.id}`, `evidence ${s} is not a source`, 'use an SRC id');
  }
  for (const l of evidence?.layers || []) for (const s of l.evidence || []) if (!srcs.has(s)) bad(FILES.evidence, `layer ${l.id}`, `evidence ${s} is not a source`, 'use an SRC id');
  return out;
}

// Batch 1 wrote exception.ownerAcceptance; Batch 2 calls it acceptedBy (the accepting authority may now be a delegated decision).
export function migrateLegacyException(rec) {
  if (!rec.exception || !('ownerAcceptance' in rec.exception)) return rec;
  const { ownerAcceptance, ...rest } = rec.exception;
  if ('acceptedBy' in rest) throw new Error(`${rec.id}: both ownerAcceptance and acceptedBy are set`);
  return { ...rec, exception: { ...rest, acceptedBy: ownerAcceptance } };
}

// ---------- V-UNITS ----------
export function vUnits({ cur }) {
  const out = []; const u = unitsOf(cur);
  for (const k of [...u.active.keys(), ...u.supplementary.keys()]) if (!UNIT_ID.test(k)) out.push(E('V-UNITS', FILES.cur, k, 'not a valid unit id', 'resource ids must be lower-case letters, digits, dot, dash or underscore'));
  const p = currentPartition(cur);
  for (const id of p.UNREFERENCED) out.push(E('V-UNITS', FILES.cur, id, 'resource is in no class (not placed, not in a topic, not in a project)', 'place it, link it or remove it'));
  const probe = { resources: { x: true }, units: {} };
  if (unitDone(probe, 'x#a') || unitDone(probe, 'x')) out.push(E('V-UNITS', 'src/roadmap/model.js', 'unitDone', 'a resource tick completed a unit', 'unitDone must read progress.units only'));
  return out;
}

// ---------- V-KEYLOCK ----------
export function vKeylock({ cur, lock, base }) {
  const out = []; const bad = (subject, problem, fix) => out.push(E('V-KEYLOCK', FILES.lock, subject, problem, fix));
  const L = lock?.resources || {};
  const data = new Map(cur.resources.filter((r) => r.sections).map((r) => [r.id, new Set(r.sections.map((s) => s.key))]));
  for (const [id, keys] of data) for (const k of keys) {
    if (L[id]?.retired?.includes(k)) bad(`${id}#${k}`, 'a retired section key is in use again', 'choose a new key; retired keys are never reused');
    else if (!L[id]?.active?.includes(k)) bad(`${id}#${k}`, 'section key is not in the lock file', 'add it to the resource\'s active list in unit-keys.lock.json');
  }
  for (const [id, e] of Object.entries(L)) for (const k of e.active || []) {
    if (!data.get(id)?.has(k)) bad(`${id}#${k}`, 'locked as active but not a section of that resource', 'move the key to retired in the lock if the section was removed');
    if ((e.retired || []).includes(k)) bad(`${id}#${k}`, 'key is both active and retired', 'keep it in one list');
  }
  if (!base) return out;
  for (const [id, b] of Object.entries(base.resources || {})) {
    const now = L[id];
    if (!now && [...(b.active || []), ...(b.retired || [])].length) bad(id, 'a resource entry with keys was deleted from the lock', 'restore it; locked keys are never removed');
    for (const k of [...(b.active || []), ...(b.retired || [])]) if (now && !(now.active || []).includes(k) && !(now.retired || []).includes(k)) bad(`${id}#${k}`, 'a locked key was removed (a rename shows as remove plus add)', 'restore it, or move it to retired');
    for (const k of b.retired || []) if ((now?.active || []).includes(k)) bad(`${id}#${k}`, 'a retired key was added back to active', 'retired keys are never reused');
  }
  // Section keys are scoped to their resource (unit id = resource#key), so two resources may share one; a move shows above as a removal.
  return out;
}

// ---------- V-EQ ----------
// Once Batch 2 is applied the arrays hold the target state, so a record's effective kind is its target (an anomaly with no target keeps its kind).
export const effectiveKind = (r, applied) => (!applied || r.population !== 'spec' ? r.kind : r.target === 'hard' ? 'hard' : r.target === 'recommended' ? 'recommended' : r.target === 'removed' ? 'absent' : r.anomaly === 'no-such-link' ? 'absent' : r.kind);
const arrayPairs = (cur) => {
  const m = new Map();
  for (const c of cur.competencies) for (const [arr, kind] of [['prereqs', 'hard'], ['recommended', 'recommended']]) for (const p of c[arr] || []) m.set(`${p}>${c.id}`, { kind, to: c.id, ld: Boolean(c.leadership) });
  return m;
};
export function vEq({ cur, prereq, evidence }) {
  const applied = evidence?.meta?.specApplied === true;
  const out = []; const pairs = arrayPairs(cur); const recs = new Map((prereq?.records || []).map((r) => [r.id, { ...r, kind: effectiveKind(r, applied) }]));
  for (const [id, a] of pairs) {
    const r = recs.get(id);
    if (!r) out.push(E('V-EQ', FILES.prereq, id, `${a.ld ? 'ladder' : 'spec-governed'} pair is in ${a.kind === 'hard' ? 'prereqs' : 'recommended'} but has no record`, 'add the record'));
    else if (r.kind !== a.kind) out.push(E('V-EQ', FILES.prereq, id, `record kind ${r.kind} but the competency arrays say ${a.kind}`, 'make the record match the arrays (the arrays stay authoritative in Batch 1)'));
  }
  for (const [id, r] of recs) if (r.kind !== 'absent' && !pairs.has(id)) out.push(E('V-EQ', FILES.prereq, id, `record kind ${r.kind} but the pair is in neither array`, 'set kind to absent or fix the arrays'));
  else if (r.kind === 'absent' && pairs.has(id)) out.push(E('V-EQ', FILES.prereq, id, 'record kind absent but the pair is in an array', 'set the right kind'));
  return out;
}

// ---------- V-PREREQ ----------
const ENUM = { population: ['spec', 'ladder-legacy', 'project'], kind: ['hard', 'recommended', 'absent'], target: ['hard', 'recommended', 'removed'], type: ['knowledge', 'capability', 'artifact'], confidence: ['high', 'med', 'low'], anomaly: ['no-such-link', 'already-recommended'], benefitStatus: ['documented', 'unresolved'], recordKind: ['HARD', 'DOWNGRADE', 'REC', 'REMOVED-NOTE', 'GAPFILL', 'LADDER-ARRAY'] };
export function vPrereq({ prereq, evidence }) {
  const applied = evidence?.meta?.specApplied === true;
  const out = []; const recs = prereq?.records || [];
  const bad = (r, problem, fix = 'follow the record contract (proposal 3.4)') => out.push(E('V-PREREQ', FILES.prereq, r.id, problem, fix));
  const ldReasons = new Set(recs.filter((r) => r.population === 'ladder-legacy').map((r) => r.legacyReason));
  if (ldReasons.size > 1) out.push(E('V-PREREQ', FILES.prereq, 'ladder-legacy', 'legacyReason differs between records', 'use one wording on all of them'));
  for (const r of recs) {
    if (r.id !== `${r.from}>${r.to}`) bad(r, 'id is not from>to');
    if (!ENUM.population.includes(r.population)) bad(r, `invalid population ${r.population}`);
    if (!ENUM.kind.includes(r.kind)) bad(r, `invalid kind ${r.kind}`);
    if (r.population === 'project') bad(r, 'project pairs get no typed records in Batch 1', 'remove it');
    if (r.population === 'ladder-legacy') {
      if (r.target !== null) bad(r, 'a ladder-legacy record has target null');
      if (!isStr(r.legacyReason)) bad(r, 'a ladder-legacy record needs a legacyReason');
    } else if (r.legacyReason !== undefined) bad(r, 'legacyReason is only for ladder-legacy records');
    if (r.population === 'spec') {
      if (r.anomaly === undefined && !ENUM.target.includes(r.target)) bad(r, 'target must be hard, recommended or removed unless the record is an anomaly');
      if (r.anomaly !== undefined && !ENUM.anomaly.includes(r.anomaly)) bad(r, `invalid anomaly ${r.anomaly}`);
      if (r.anomaly === 'no-such-link' && (r.target !== null || r.kind !== 'absent')) bad(r, 'a no-such-link record has kind absent and target null');
      if (r.target === null && r.anomaly === undefined) bad(r, 'target null is only for anomaly and ladder-legacy records');
    }
    if (r.target === 'hard') {
      if (!ENUM.type.includes(r.type)) bad(r, 'target hard needs a type'); if (!isStr(r.whatBreaks)) bad(r, 'target hard needs whatBreaks'); if (!ENUM.confidence.includes(r.confidence)) bad(r, 'target hard needs a confidence');
    } else for (const k of ['type', 'whatBreaks', 'confidence']) if (r[k] !== undefined && r[k] !== null) bad(r, `${k} is only for target hard`);
    if (r.target === 'recommended') {
      if (!ENUM.benefitStatus.includes(r.benefitStatus)) bad(r, 'target recommended needs benefitStatus');
      if (r.benefitStatus === 'documented' && !isStr(r.benefit)) bad(r, 'benefitStatus documented needs a benefit text');
      if (r.benefitStatus === 'unresolved' && r.benefit) bad(r, 'benefitStatus unresolved must not carry a benefit text');
      if (r.kind === 'hard' && !isStr(r.downgradeReason)) bad(r, 'a downgrade needs its downgradeReason');
      if (r.benefit && r.benefit === r.downgradeReason) bad(r, 'benefit is a copy of downgradeReason', 'write a benefit line, or leave it unresolved for the owner');
    } else for (const k of ['benefit', 'benefitStatus']) if (r[k] !== undefined && r[k] !== null) bad(r, `${k} is only for target recommended`);
    if (r.downgradeReason !== undefined && !(r.kind === 'hard' && r.target === 'recommended')) bad(r, 'downgradeReason is only for a hard to recommended downgrade');
    if (r.exception !== undefined && r.exception !== null && !(isStr(r.exception.rationale) && 'acceptedBy' in r.exception && !('ownerAcceptance' in r.exception))) bad(r, 'exception needs a rationale and an acceptedBy (null until accepted); ownerAcceptance is the retired name');
    if (!Array.isArray(r.provenance) || !r.provenance.length) bad(r, 'provenance is empty');
    else for (const p of r.provenance) if (!isStr(p.file) || !ENUM.recordKind.includes(p.record)) bad(r, 'invalid provenance entry');
  }
  const adj = new Map();
  for (const r of recs) if (effectiveKind(r, applied) !== 'absent') { if (!adj.has(r.from)) adj.set(r.from, []); adj.get(r.from).push(r.to); }
  const st = new Map(); let cyc = null;
  const visit = (n, trail) => { if (cyc || st.get(n) === 2) return; if (st.get(n) === 1) { cyc = [...trail, n]; return; } st.set(n, 1); for (const m of adj.get(n) || []) visit(m, [...trail, n]); st.set(n, 2); };
  for (const n of adj.keys()) visit(n, []);
  if (cyc) out.push(E('V-PREREQ', FILES.prereq, cyc.join(' > '), 'prerequisite cycle', 'remove one link'));
  return out;
}

// ---------- V-COUNTS (returns the table too) ----------
export function vCounts({ cur, prereq, evidence }) {
  const applied = evidence?.meta?.specApplied === true;
  const out = []; const info = []; const recs = prereq?.records || [];
  const pairs = arrayPairs(cur); const ld = [...pairs.values()].filter((p) => p.ld); const nonLd = [...pairs.entries()].filter(([, p]) => !p.ld);
  const specIds = new Set(cur.competencies.filter((c) => !c.leadership).map((c) => c.id));
  const proj = cur.projects.reduce((a, p) => a + (p.prereqs || []).length + (p.recommended || []).length, 0);
  const spec = recs.filter((r) => r.population === 'spec'); const anomalies = spec.filter((r) => r.anomaly);
  const n = (f) => spec.filter(f).length;
  const hh = n((r) => r.kind === 'hard' && r.target === 'hard'), dg = n((r) => r.kind === 'hard' && r.target === 'recommended'), rm = n((r) => r.kind === 'hard' && r.target === 'removed'), rr = n((r) => r.kind === 'recommended');
  const present = nonLd.filter(([, p]) => specIds.has(p.to)).length;
  info.push(`P-SPEC pairs in the arrays: ${present} (${nonLd.filter(([, p]) => specIds.has(p.to) && p.kind === 'hard').length} hard, ${nonLd.filter(([, p]) => specIds.has(p.to) && p.kind === 'recommended').length} recommended)`);
  info.push(`P-SPEC records: ${spec.length} = ${present} present pairs (${hh} hard to hard + ${dg} downgraded + ${rm} removed + ${rr} recommended) + ${n((r) => r.kind === 'absent')} decision-only pairs; anomalous records: ${anomalies.map((r) => `${r.id} ${r.anomaly}`).join(', ') || 'none'}`);
  info.push(`P-SPEC downgrades without a benefit line: ${spec.filter((r) => r.benefitStatus === 'unresolved').length} (benefitStatus unresolved; each is an acknowledged record in scripts/fixtures/acknowledged-benefits.json, never invented)`);
  info.push(`P-LD pairs: ${ld.length} in the arrays, ${recs.filter((r) => r.population === 'ladder-legacy').length} legacy records; P-PROJ pairs: ${proj} (count only, no typed records)`);
  if (applied) {
    const eh = n((r) => effectiveKind(r, true) === 'hard'), er = n((r) => effectiveKind(r, true) === 'recommended');
    info.push(`P-SPEC after Batch 2: ${eh} hard + ${er} recommended = ${eh + er} target pairs, ${n((r) => effectiveKind(r, true) === 'absent')} records with no pair (removed or no such link)`);
    if (eh + er !== present) out.push(E('V-COUNTS', FILES.prereq, 'P-SPEC', `records give ${eh + er} target pairs but the arrays hold ${present}`, 'every array pair needs exactly one record with that target'));
  } else if (hh + dg + rm + rr !== present) out.push(E('V-COUNTS', FILES.prereq, 'P-SPEC', `records account for ${hh + dg + rm + rr} of ${present} array pairs`, 'every array pair needs exactly one non-anomalous record'));
  return { out, info };
}

// ---------- acknowledged unresolved benefits ----------
// A downgrade with no benefit line is allowed only while it is listed, with its exact downgradeReason, in scripts/fixtures/acknowledged-benefits.json.
// A new unresolved record, a changed reason, or an entry whose record now has a benefit (or is gone) fails: the list never goes stale.
export function acknowledgedBenefitErrors({ prereq, fixture }) {
  const out = []; const F = 'scripts/fixtures/acknowledged-benefits.json'; const bad = (s, p, f) => out.push(E('V-COUNTS', F, s, p, f));
  const entries = new Map((fixture?.entries || []).map((e) => [e.id, e])); const unresolved = new Map();
  for (const r of prereq?.records || []) if (r.population === 'spec' && r.target === 'recommended' && r.benefitStatus === 'unresolved') unresolved.set(r.id, r);
  for (const [id, r] of unresolved) { const e = entries.get(id); if (!e) bad(id, 'downgrade has no benefit line and is not an acknowledged record', 'add a REC line to the spec, or list it in the fixture after review'); else if (e.downgradeReason !== r.downgradeReason) bad(id, 'its downgradeReason changed since it was acknowledged', 're-review it and update the fixture'); }
  for (const [id, e] of entries) { if (!unresolved.has(id)) bad(id, 'stale acknowledged entry: the record is gone or now has a benefit line', 'remove it from the fixture'); else if (!isStr(e.downgradeReason)) bad(id, 'entry has no downgradeReason', 'copy the record\'s downgradeReason'); }
  return out;
}

// ---------- V-LAYER ----------
export function vLayer({ cur, prereq, evidence }) {
  const out = []; const info = []; const applied = evidence?.meta?.specApplied === true; const layered = cur.competencies.filter((c) => 'layer' in c);
  info.push(`P-SPEC competencies with a layer: ${layered.filter((c) => !c.leadership).length} (populated by the Batch 2 generator)`);
  const ranks = new Map();
  for (const c of layered) if ('rank' in c) { const k = `${c.phase}:${c.rank}`; if (ranks.has(k)) out.push(E('V-LAYER', FILES.cur, c.id, `rank ${c.rank} is also used by ${ranks.get(k)} in phase ${c.phase}`, 'ranks are unique within a phase')); ranks.set(k, c.id); }
  const by = new Map(cur.competencies.map((c) => [c.id, c]));
  for (const r of prereq?.records || []) {
    if (effectiveKind(r, applied) !== 'hard') continue;
    const a = by.get(r.from), b = by.get(r.to); if (!a || !b || !('layer' in a) || !('layer' in b)) continue;
    if (a.layer > b.layer) {
      const ok = r.exception && isStr(r.exception.rationale) && isStr(r.exception.acceptedBy);
      if (!ok) (applied ? out : info).push(applied ? E('V-LAYER', FILES.prereq, r.id, 'cross-layer HARD link without an accepted exception', 'record the rationale and the accepting decision (acceptedBy)') : `cross-layer HARD link ${r.id} has no accepted exception yet (error once specApplied is true)`);
    } else if ('rank' in a && 'rank' in b && a.phase === b.phase && a.rank >= b.rank) out.push(E('V-LAYER', FILES.prereq, r.id, 'HARD link against the reviewed order', 'fix the rank'));
  }
  return { out, info };
}

// ---------- V-SRC, V-DEC ----------
export function vSrc({ evidence, pinned = ['SRC-05', 'SRC-10'] }) {
  const out = []; const src = evidence?.sources || []; const bad = (s, p, f) => out.push(E('V-SRC', FILES.evidence, s, p, f));
  src.forEach((s, i) => {
    if (s.id !== `SRC-${String(i).padStart(2, '0')}`) bad(s.id, 'source ids must be contiguous from SRC-00', 'renumber');
    if (!['E1', 'E2', 'E3', 'E4'].includes(s.level)) bad(s.id, `invalid level ${s.level}`, 'use E1 to E4');
    if (!['verified-live', 'doi-verified', 'verified-earlier', 'not-reverified', 'blocked', 'internal'].includes(s.verification)) bad(s.id, `invalid verification ${s.verification}`, 'use a listed value');
    if (s.url !== null && !/^https:\/\//.test(s.url)) bad(s.id, 'url must be https or null', 'fix the url');
    if (s.verification !== 'internal' && s.url === null) bad(s.id, 'an external source needs a url', 'add it');
    if (s.checkedOn !== null && !DATE.test(s.checkedOn)) bad(s.id, 'checkedOn must be YYYY-MM-DD or null', 'fix the date');
    if (s.verification === 'internal' && s.checkedOn !== null) bad(s.id, 'an internal source has no check date', 'set null');
  });
  for (const id of pinned) { const s = src.find((x) => x.id === id); if (s && /^verified|^doi/.test(s.verification)) bad(id, `${id} is recorded as ${s.verification} but the spec says it was not verified`, 'keep not-reverified or blocked until re-verified'); }
  const weak = new Set(src.filter((s) => ['not-reverified', 'blocked'].includes(s.verification)).map((s) => s.id));
  for (const d of evidence?.decisions || []) if (d.decisionType === 'evidence-supported' && d.evidence?.length && d.evidence.every((e) => weak.has(e))) bad(d.id, 'claims external support from unverified sources only', 'cite a verified source or change the type');
  for (const p of evidence?.phases || []) if (p.decisionType === 'evidence-supported' && p.evidence?.length && p.evidence.every((e) => weak.has(e))) bad(`phase ${p.id}`, 'claims external support from unverified sources only', 'cite a verified source or change the type');
  return out;
}
const BASIS_STATUS = { 'owner-decision': 'documented-confirmed', 'delegated-decision': 'delegated-recorded', 'design-decision': 'documented-not-confirmed', 'derived-fact': 'documented-not-confirmed', 'awaiting-owner': 'open' };
export function vDec({ cur, prereq, evidence }) {
  const out = []; const bad = (d, p, f = 'follow the decision contract (proposal 3.5)') => out.push(E('V-DEC', FILES.evidence, d.id, p, f));
  for (const d of evidence?.decisions || []) {
    if (!/^DEC-\d{3}$/.test(d.id)) bad(d, 'id is not DEC-nnn');
    if (!['owner-decision', 'design-decision', 'derived-fact', 'visual-not-applicable', 'link-decision', 'awaiting-owner'].includes(d.kind)) bad(d, `invalid kind ${d.kind}`);
    if (BASIS_STATUS[d.basis] === undefined) bad(d, `invalid basis ${d.basis}`);
    else if (d.status !== BASIS_STATUS[d.basis]) bad(d, `basis ${d.basis} goes with status ${BASIS_STATUS[d.basis]}, not ${d.status}`);
    if (!isStr(d.subject) || !isStr(d.decision) || !isStr(d.sourceRef)) bad(d, 'subject, decision and sourceRef are required');
    if (d.date !== null && !DATE.test(d.date || '')) bad(d, 'date must be YYYY-MM-DD or null');
    if (!['owner-decision', 'delegated-decision'].includes(d.basis) && d.date) bad(d, 'only an owner or a delegated decision carries a date', 'the source gives no date for it; use null');
    if (d.basis === 'delegated-decision') {
      if (!d.date) bad(d, 'a delegated decision needs the date of the ruling');
      if (!isStr(d.rationale)) bad(d, 'a delegated decision needs a rationale');
      if (!/^docs\/roadmap-plan\/batch-2\/decision-register\.md:\d+$/.test(d.sourceRef || '')) bad(d, 'a delegated decision cites a line of the decision register');
      if (+d.id.slice(4) < 30) bad(d, 'delegated decisions start at DEC-030; DEC-024 to DEC-029 are retired');
    }
    if (d.basis !== 'delegated-decision' && d.status === 'delegated-recorded') bad(d, 'only a delegated decision is delegated-recorded');
    if ((evidence?.meta?.retiredDecisionIds || []).includes(d.id)) bad(d, 'this decision id is retired and must not be reused');
    for (const k of ['rationale', 'decisionConfidence']) if (d[k] !== null && d[k] !== undefined && !isStr(d[k])) bad(d, `${k} must be text or null`);
    if (!subjectResolves(d.subject || '', { cur, prereq, evidence })) bad(d, `subject ${d.subject} does not resolve`);
  }
  return out;
}

// ---------- V-LEARN (only competencies already in the new model) ----------
export function vLearn({ cur }) {
  const out = []; const modelled = cur.competencies.filter((c) => (c.learn || []).some((l) => 'position' in l));
  for (const c of modelled) {
    const L = c.learn; const bad = (p) => out.push(E('V-LEARN', FILES.cur, c.id, p, 'follow the learn entry contract (proposal 3.3)'));
    if (L.filter((l) => l.position === 'START').length !== 1) bad('needs exactly one START');
    L.forEach((l, i) => {
      if (i && POSITIONS.indexOf(l.position) < POSITIONS.indexOf(L[i - 1].position)) bad('positions must not go backwards');
      if (i && !(l.order > L[i - 1].order)) bad('order must increase down the list');
      if (isStr(l.purpose)) { const w = l.purpose.trim().split(/\s+/).length; if (w < 6 || w > 20) bad(`purpose of ${l.res} has ${w} words (6 to 20)`); } else bad(`${l.res} has no purpose`);
    });
    if (!L.some((l) => l.visual === true) && !c.visualDecision) bad('needs a visual entry or a visualDecision');
  }
  return out;
}

// ---------- inventory (current and target partitions against the committed target fixture) ----------
export function inventoryErrors({ targetIds, target, fixture, verdicts, placed, retired }) {
  const out = []; const bad = (s, p, f) => out.push(E('V-INV', 'scripts/fixtures/spec-target-partition.json', s, p, f));
  const all = [...target.ACTIVE, ...target.SUPPLEMENTARY, ...target.RETIRED, ...target.UNREFERENCED];
  if (all.length !== targetIds.size || new Set(all).size !== all.length || all.some((i) => !targetIds.has(i))) bad('target', 'classes are not disjoint and exhaustive over the resource ids', 'every id is in exactly one class');
  for (const k of ['ACTIVE', 'SUPPLEMENTARY', 'RETIRED', 'UNREFERENCED']) {
    const fx = new Set(fixture[k] || []), now = new Set(target[k]);
    for (const id of now) if (!fx.has(id)) bad(id, `computed ${k} but not in the fixture's ${k}`, 'review the change, then regenerate the fixture (roadmap-spec-check --write)');
    for (const id of fx) if (!now.has(id)) bad(id, `in the fixture's ${k} but not computed ${k}`, 'review the change, then regenerate the fixture');
  }
  for (const v of verdicts) {
    if (!targetIds.has(v.id)) bad(v.id, 'verdict id is not a resource', 'fix the spec line or the catalogue');
    else if (v.verdict === 'KEEP' && placed.has(v.id) && !target.ACTIVE.includes(v.id)) bad(v.id, 'a KEEP resource that a sequence places is not ACTIVE', 'a placed resource is ACTIVE');
  }
  for (const id of retired) if (!targetIds.has(id)) bad(id, 'retired id is not a resource', 'fix the spec line');
  return out;
}

// ---------- V-TESTS ----------
export const testWiringErrors = (testScript, files) => files.filter((f) => !testScript.includes(f)).map((f) => E('V-TESTS', 'package.json', f, 'test file is not in the "test" script, so CI never runs it', 'add it to the test script'));

// The platform a resource comes from: its provider without the partner or author in brackets
// ("DeepLearning.AI (with Arize AI)" and "DeepLearning.AI and Stanford Online" are both DeepLearning.AI).
export const platformOf = (r) => r.provider.replace(/\s*\(.*?\)/g, '').replace(/\s+(with|and)\s.*$/, '').trim();

// Resource formats, grouped so the filter stays short.
export const FORMATS = [
  { value: 'course', label: 'Courses', types: ['course', 'specialization', 'lecture-series'] },
  { value: 'video', label: 'Videos', types: ['video'] },
  { value: 'interactive', label: 'Interactive', types: ['interactive', 'explorable', 'simulation', 'game'] },
  { value: 'doc', label: 'Docs and tools', types: ['doc', 'tool', 'pattern-library'] },
  { value: 'article', label: 'Articles and papers', types: ['article', 'paper'] },
  { value: 'book', label: 'Books', types: ['book'] },
  { value: 'standard', label: 'Standards and law', types: ['standard', 'law'] },
];

export const POSITION_NAME = { START: 'Start here', PRACTISE: 'Practise', DEEPEN: 'Deepen', REFERENCE: 'Reference' };
