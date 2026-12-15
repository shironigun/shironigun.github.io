// The learning-unit model (Batch 1: nothing in the app reads it yet) and the pure validators for the new data files.
// No I/O and no React: scripts/roadmap-model-check.mjs reads the files, calls these and prints the problems.

// A unit is one thing a learner can finish: a whole resource (its id) or one authored section of it (id#sectionKey).
export const UNIT_ID = /^[a-z0-9][a-z0-9._-]*(#[a-z0-9]+(-[a-z0-9]+)*)?$/;
export const SECTION_KEY = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const POSITIONS = ['START', 'PRACTISE', 'DEEPEN', 'REFERENCE'];
export const unitId = (l) => (l.section ? `${l.res}#${l.section}` : l.res);

// A whole-resource tick never completes a section, and nothing else is consulted: progress.resources is ignored on purpose.
export const unitDone = (progress, unit) => progress?.units?.[unit] === true;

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
    }
  }
  for (const c of cur.competencies) {
    for (const l of c.learn || []) {
      if ('section' in l && !SECTION_KEY.test(l.section)) bad(`${c.id}:${l.res}`, 'invalid section');
      if ('position' in l && !POSITIONS.includes(l.position)) bad(`${c.id}:${l.res}`, `invalid position ${l.position}`);
      if ('order' in l && !(Number.isInteger(l.order) && l.order > 0)) bad(`${c.id}:${l.res}`, 'order must be a positive integer');
      if ('visual' in l && typeof l.visual !== 'boolean') bad(`${c.id}:${l.res}`, 'visual must be true or false');
      for (const k of ['scope', 'purpose']) if (k in l && !isStr(l[k])) bad(`${c.id}:${l.res}`, `${k} must be non-empty text`);
    }
    if ('layer' in c && !(Number.isInteger(c.layer) && c.layer >= 1 && c.layer <= 4)) bad(c.id, 'layer must be 1 to 4');
    if ('rank' in c && !(Number.isInteger(c.rank) && c.rank > 0)) bad(c.id, 'rank must be a positive integer');
    if ('visualDecision' in c && !isStr(c.visualDecision)) bad(c.id, 'visualDecision must be a decision id');
  }
  return out;
}

// ---------- V-REF ----------
export function subjectResolves(s, { cur, prereq }) {
  const comps = new Set(cur.competencies.map((c) => c.id)), res = new Set(cur.resources.map((r) => r.id)), pairs = new Set((prereq?.records || []).map((r) => r.id));
  return s.split(',').every((x) => x === 'roadmap' || comps.has(x) || res.has(x) || pairs.has(x) || /^(phase|layer):\d$/.test(x));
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
    const oa = r.exception?.ownerAcceptance;
    if (oa && decs.get(oa)?.basis !== 'owner-decision') bad(FILES.prereq, r.id, `ownerAcceptance ${oa} is not an owner-decision`, 'record the owner decision first');
  }
  for (const d of evidence?.decisions || []) {
    for (const s of d.evidence || []) if (!srcs.has(s)) bad(FILES.evidence, d.id, `evidence ${s} is not a source`, 'use an SRC id');
    if (!subjectResolves(d.subject, { cur, prereq })) bad(FILES.evidence, d.id, `subject ${d.subject} does not resolve`, 'use a competency, resource or pair id');
  }
  for (const p of evidence?.phases || []) {
    if (!phases.has(p.id)) bad(FILES.evidence, `phase ${p.id}`, 'not a phase of curriculum.json', 'use an existing phase id');
    for (const s of p.evidence || []) if (!srcs.has(s)) bad(FILES.evidence, `phase ${p.id}`, `evidence ${s} is not a source`, 'use an SRC id');
  }
  for (const l of evidence?.layers || []) for (const s of l.evidence || []) if (!srcs.has(s)) bad(FILES.evidence, `layer ${l.id}`, `evidence ${s} is not a source`, 'use an SRC id');
  return out;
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
  const owner = new Map(); for (const [id, b] of Object.entries(base.resources || {})) for (const k of [...(b.active || []), ...(b.retired || [])]) owner.set(k, id);
  for (const [id, e] of Object.entries(L)) for (const k of [...(e.active || []), ...(e.retired || [])]) if (owner.has(k) && owner.get(k) !== id) bad(`${id}#${k}`, `key moved from resource ${owner.get(k)}`, 'a key keeps its resource');
  return out;
}

// ---------- V-EQ ----------
const arrayPairs = (cur) => {
  const m = new Map();
  for (const c of cur.competencies) for (const [arr, kind] of [['prereqs', 'hard'], ['recommended', 'recommended']]) for (const p of c[arr] || []) m.set(`${p}>${c.id}`, { kind, to: c.id, ld: Boolean(c.leadership) });
  return m;
};
export function vEq({ cur, prereq }) {
  const out = []; const pairs = arrayPairs(cur); const recs = new Map((prereq?.records || []).map((r) => [r.id, r]));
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
export function vPrereq({ prereq }) {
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
    if (r.exception !== undefined && r.exception !== null && !(isStr(r.exception.rationale) && 'ownerAcceptance' in r.exception)) bad(r, 'exception needs a rationale and an ownerAcceptance (null until accepted)');
    if (!Array.isArray(r.provenance) || !r.provenance.length) bad(r, 'provenance is empty');
    else for (const p of r.provenance) if (!isStr(p.file) || !ENUM.recordKind.includes(p.record)) bad(r, 'invalid provenance entry');
  }
  const adj = new Map();
  for (const r of recs) if (r.kind !== 'absent') { if (!adj.has(r.from)) adj.set(r.from, []); adj.get(r.from).push(r.to); }
  const st = new Map(); let cyc = null;
  const visit = (n, trail) => { if (cyc || st.get(n) === 2) return; if (st.get(n) === 1) { cyc = [...trail, n]; return; } st.set(n, 1); for (const m of adj.get(n) || []) visit(m, [...trail, n]); st.set(n, 2); };
  for (const n of adj.keys()) visit(n, []);
  if (cyc) out.push(E('V-PREREQ', FILES.prereq, cyc.join(' > '), 'prerequisite cycle', 'remove one link'));
  return out;
}

// ---------- V-COUNTS (returns the table too) ----------
export function vCounts({ cur, prereq }) {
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
  info.push(`P-SPEC downgrades without a benefit line: ${spec.filter((r) => r.benefitStatus === 'unresolved').length} (benefitStatus unresolved; Batch 2 needs owner-approved wording)`);
  info.push(`P-LD pairs: ${ld.length} in the arrays, ${recs.filter((r) => r.population === 'ladder-legacy').length} legacy records; P-PROJ pairs: ${proj} (count only, no typed records)`);
  if (hh + dg + rm + rr !== present) out.push(E('V-COUNTS', FILES.prereq, 'P-SPEC', `records account for ${hh + dg + rm + rr} of ${present} array pairs`, 'every array pair needs exactly one non-anomalous record'));
  return { out, info };
}

// ---------- V-LAYER ----------
export function vLayer({ cur, prereq, evidence }) {
  const out = []; const info = []; const applied = evidence?.meta?.specApplied === true; const layered = cur.competencies.filter((c) => 'layer' in c);
  info.push(`P-SPEC competencies with a layer: ${layered.filter((c) => !c.leadership).length} (layer and rank are populated in Batch 2)`);
  const ranks = new Map();
  for (const c of layered) if ('rank' in c) { const k = `${c.phase}:${c.rank}`; if (ranks.has(k)) out.push(E('V-LAYER', FILES.cur, c.id, `rank ${c.rank} is also used by ${ranks.get(k)} in phase ${c.phase}`, 'ranks are unique within a phase')); ranks.set(k, c.id); }
  const by = new Map(cur.competencies.map((c) => [c.id, c]));
  for (const r of prereq?.records || []) {
    if (r.kind !== 'hard') continue;
    const a = by.get(r.from), b = by.get(r.to); if (!a || !b || !('layer' in a) || !('layer' in b)) continue;
    if (a.layer > b.layer) {
      const ok = r.exception && isStr(r.exception.rationale) && isStr(r.exception.ownerAcceptance);
      if (!ok) (applied ? out : info).push(applied ? E('V-LAYER', FILES.prereq, r.id, 'cross-layer HARD link without an accepted exception', 'record rationale and owner acceptance') : `cross-layer HARD link ${r.id} has no accepted exception yet (error once specApplied is true)`);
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
const BASIS_STATUS = { 'owner-decision': 'documented-confirmed', 'design-decision': 'documented-not-confirmed', 'derived-fact': 'documented-not-confirmed', 'awaiting-owner': 'open' };
export function vDec({ cur, prereq, evidence }) {
  const out = []; const bad = (d, p, f = 'follow the decision contract (proposal 3.5)') => out.push(E('V-DEC', FILES.evidence, d.id, p, f));
  for (const d of evidence?.decisions || []) {
    if (!/^DEC-\d{3}$/.test(d.id)) bad(d, 'id is not DEC-nnn');
    if (!['owner-decision', 'design-decision', 'derived-fact', 'visual-not-applicable', 'link-decision', 'awaiting-owner'].includes(d.kind)) bad(d, `invalid kind ${d.kind}`);
    if (BASIS_STATUS[d.basis] === undefined) bad(d, `invalid basis ${d.basis}`);
    else if (d.status !== BASIS_STATUS[d.basis]) bad(d, `basis ${d.basis} goes with status ${BASIS_STATUS[d.basis]}, not ${d.status}`);
    if (!isStr(d.subject) || !isStr(d.decision) || !isStr(d.sourceRef)) bad(d, 'subject, decision and sourceRef are required');
    if (d.date !== null && !DATE.test(d.date || '')) bad(d, 'date must be YYYY-MM-DD or null');
    if (d.basis !== 'owner-decision' && d.date) bad(d, 'only an owner decision carries a date', 'the source gives no date for it; use null');
    for (const k of ['rationale', 'decisionConfidence']) if (d[k] !== null && d[k] !== undefined && !isStr(d[k])) bad(d, `${k} must be text or null`);
    if (!subjectResolves(d.subject || '', { cur, prereq })) bad(d, `subject ${d.subject} does not resolve`);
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
      if (isStr(l.purpose)) { const w = l.purpose.trim().split(/\s+/).length; if (w < 10 || w > 20) bad(`purpose of ${l.res} has ${w} words (10 to 20)`); } else bad(`${l.res} has no purpose`);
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
