// Batch 6a: the evidence surfaces' model. Pure, no React. Every string a learner reads here is one of three things: a field copied
// from the data, a fixed label from LABELS (a closed list), or a count computed from the data. Nothing is generated, and a missing
// reason is shown as its label, never as a guess. Lists inherit the shared sequence models (never object-key or source-array order).
import { prereqsInOrder, projectPrereqsInOrder } from './sequence';
import { inOrder } from './tabModel';

export const LABELS = {
  noReason: 'No recorded reason.',
  noBenefit: 'No benefit recorded.',
  notVerified: 'Not verified.',
  noDate: 'No date recorded.',
  notRecorded: 'Not recorded.',
  required: 'Required first',
  recommended: 'Helps to know first',
  evidenceSupported: 'Evidence-supported',
  judgement: 'Judgement',
  mixed: 'Mixed: part evidence, part judgement',
  internal: 'Internal record, not externally verified',
  'doi-verified': 'DOI verified',
  'verified-live': 'Verified live',
  'verified-earlier': 'Verified earlier',
  'not-reverified': 'Not re-verified',
  blocked: 'Blocked',
  rankLimit: 'Individual competency ranks have no recorded explanation in the data. The overall layer and phase ordering is documented separately.',
  sourceNote: 'Verifying a source shows that the source exists and says what is recorded. It does not prove every claim that uses it. Each source lists what it does not claim.',
  judgementNote: 'A judgement label is not a citation. It means the order is a reasoned choice that the evidence does not settle.',
};
export const TYPE_LABEL = { knowledge: 'Knowledge', capability: 'Capability', artifact: 'Artifact' };
const DECISION_LABEL = { 'evidence-supported': LABELS.evidenceSupported, judgement: LABELS.judgement, mixed: LABELS.mixed };

// The id of a phase's section on the method page; the Map phase control and the page both read it.
export const phaseAnchor = (id) => `phase-${id}`;
// A #phase-N address is kept only when it names a phase that exists; anything else is dropped.
export const anchorFor = (hash, phases) => (phases.some((p) => phaseAnchor(p.id) === hash) ? hash : null);
export const EXIT_TITLE = 'By the end of this phase';

const idOf = (x) => (typeof x === 'string' ? x : x?.id);
// A lookup by id: nothing here reads a position in a file.
const byId = (list) => new Map((list || []).map((x) => [idOf(x), x]));
// Place items by the number in their id (SRC-07 -> 7, a layer or phase id -> itself): a bucket, never a sort.
const numOf = (id) => Number(String(id).replace(/^\D+/, ''));
const bucket = (list) => { const slot = []; for (const x of list || []) slot[numOf(x.id)] = x; return slot.filter(Boolean); };

// ---- prerequisites ---------------------------------------------------------------------------------------------------------
// One row per prerequisite, for the item `to`. kind 'required' reads a hard record, 'recommended' a recommended one. A pair with no
// matching record is shown as its empty label.
export function prereqWhy(ev, from, to, kind) {
  const rec = byId(ev.records).get(`${from}>${to}`);
  const want = kind === 'required' ? 'hard' : 'recommended';
  const row = { id: from, to, kind, state: 'none' };
  if (!rec || rec.target !== want) return { ...row, empty: kind === 'required' ? LABELS.noReason : LABELS.noBenefit };
  if (kind === 'required') {
    if (!rec.whatBreaks) return { ...row, empty: LABELS.noReason };
    return { ...row, state: 'documented', type: rec.type || null, typeLabel: TYPE_LABEL[rec.type] || LABELS.notRecorded, whatBreaks: rec.whatBreaks, confidence: rec.confidence || null };
  }
  if (!rec.benefit) return { ...row, empty: LABELS.noBenefit };
  return { ...row, state: 'documented', benefit: rec.benefit, confidence: rec.confidence || null };
}

// A competency's "Needs" and "Helps" rows, in the Map order.
export function competencyWhy(ev, idx, c) {
  return {
    required: prereqsInOrder(idx.seq, c.id).map((x) => prereqWhy(ev, x, c.id, 'required')),
    recommended: inOrder(idx, c.recommended || []).map((x) => prereqWhy(ev, x, c.id, 'recommended')),
  };
}

// A project's required rows, in the order a learner meets them. Projects have no prerequisite records today, so this is the empty
// label for each, unless a record exists.
export function projectWhy(ev, idx, p) {
  return { required: projectPrereqsInOrder(idx.seq, idx.projSeq, p).map((x) => prereqWhy(ev, x, p.id, 'required')) };
}

// ---- sources, phases, layers, resources -----------------------------------------------------------------------------------
export function sourceList(ev) {
  return bucket(ev.evidence.sources).map((s) => ({
    id: s.id, title: s.title, url: s.url || null, level: s.level || null,
    verification: s.verification || null, verificationLabel: LABELS[s.verification] || LABELS.notRecorded,
    checkedOn: s.checkedOn || null, checked: s.checkedOn || LABELS.noDate,
    scope: s.scope || null, confidence: s.evidenceConfidence || null,
  }));
}
const sourcesOf = (ev, ids) => { const want = new Set(ids || []); return sourceList(ev).filter((s) => want.has(s.id)); };

export function phaseWhy(ev, phaseId) {
  const p = byId(ev.evidence.phases).get(phaseId);
  if (!p) return null;
  return {
    id: p.id, objective: p.objective || null, exitCapabilities: p.exitCapabilities || [], whyHere: p.whyHere || null,
    decisionType: p.decisionType || null, decisionLabel: DECISION_LABEL[p.decisionType] || LABELS.notRecorded,
    confidence: p.decisionConfidence || null, wouldChangeIf: p.wouldChangeIf || null, sources: sourcesOf(ev, p.evidence),
  };
}

export function layerWhy(ev, layerId) {
  const l = byId(ev.evidence.layers).get(layerId);
  if (!l) return null;
  return { id: l.id, name: l.name, parallelGroup: l.parallelGroup || null, why: l.why || null, doesNotClaim: l.doesNotClaim || [], sources: sourcesOf(ev, l.evidence) };
}

export function resourceWhy(r) {
  return { id: r.id, why: r.why || null, source: r.source || null, verified: r.verified || null, verifiedLabel: r.verified || LABELS.notVerified, status: r.status || null };
}

// ---- the limits, counted from the data ------------------------------------------------------------------------------------
// Every number is computed here; nothing is typed in. A limit that does not apply (a count of zero) is dropped, never padded.
export function limits(ev, idx) {
  const recs = ev.records || [];
  const recommended = recs.filter((r) => r.population === 'spec' && r.target === 'recommended');
  const noBenefit = recommended.filter((r) => !r.benefit).length;
  let projectNoReason = 0; let projectTotal = 0;
  for (const p of idx.projects) for (const x of p.prereqs || []) { projectTotal += 1; if (prereqWhy({ records: recs }, x, p.id, 'required').state !== 'documented') projectNoReason += 1; }
  const res = idx.resources || [];
  const noTests = res.filter((r) => !r.inclusionTests).length;
  const placementCount = idx.competencies.reduce((n, c) => n + (c.learn || []).length, 0);
  const noRatings = idx.competencies.reduce((n, c) => n + (c.learn || []).filter((l) => !l.ratings).length, 0);
  const srcs = sourceList(ev);
  const count = (v) => srcs.filter((s) => s.verification === v).length;
  const out = [];
  if (noBenefit) out.push({ key: 'benefit', n: noBenefit, of: recommended.length, text: `${noBenefit} of ${recommended.length} recommended links have no recorded benefit.` });
  if (projectNoReason) out.push({ key: 'projects', n: projectNoReason, of: projectTotal, text: `${projectNoReason} of ${projectTotal} project prerequisites have no recorded reason.` });
  out.push({ key: 'ranks', text: LABELS.rankLimit });
  if (noTests) out.push({ key: 'tests', n: noTests, of: res.length, text: `${noTests} of ${res.length} resources have no recorded inclusion test results. Only the recorded reason, source and check date are shown.` });
  if (noRatings) out.push({ key: 'ratings', n: noRatings, of: placementCount, text: `${noRatings} of ${placementCount} placements have no recorded ratings. No score is shown.` });
  if (count('not-reverified')) out.push({ key: 'notReverified', n: count('not-reverified'), of: srcs.length, text: `${count('not-reverified')} of ${srcs.length} sources are recorded as not re-verified.` });
  if (count('blocked')) out.push({ key: 'blocked', n: count('blocked'), of: srcs.length, text: `${count('blocked')} of ${srcs.length} sources are recorded as blocked.` });
  if (count('internal')) out.push({ key: 'internal', n: count('internal'), of: srcs.length, text: `${count('internal')} of ${srcs.length} sources are internal records, not external validation.` });
  return out;
}

// ---- the method page ----------------------------------------------------------------------------------------------------
export function methodPage(ev, idx) {
  const recs = ev.records || [];
  const hardRecs = recs.filter((r) => r.population === 'spec' && r.target === 'hard');
  const hard = hardRecs.length;
  const hardDocumented = hardRecs.filter((r) => r.type && r.whatBreaks).length;
  const rec = recs.filter((r) => r.population === 'spec' && r.target === 'recommended').length;
  return {
    summary: [
      { key: 'competencies', n: idx.competencies.length, text: `${idx.competencies.length} competencies in ${idx.phases.length} phases and ${(ev.evidence.layers || []).length} layers.` },
      { key: 'hard', n: hardDocumented, of: hard, text: `${hardDocumented} of ${hard} required links have a recorded type and a recorded reason for what breaks without them.` },
      { key: 'recommended', n: rec, text: `${rec} recommended links.` },
      { key: 'sources', n: (ev.evidence.sources || []).length, text: `${(ev.evidence.sources || []).length} sources.` },
    ],
    layers: bucket(ev.evidence.layers).map((l) => layerWhy(ev, l.id)),
    phases: bucket(ev.evidence.phases).map((p) => phaseWhy(ev, p.id)),
    sources: sourceList(ev),
    limits: limits(ev, idx),
    sourceNote: LABELS.sourceNote,
    judgementNote: LABELS.judgementNote,
  };
}
