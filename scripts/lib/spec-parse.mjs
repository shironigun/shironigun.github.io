// Read-only parser for the roadmap build spec (docs/roadmap-plan/spec) and the derivations Batch 1 ships from it:
// the typed prerequisite records, the evidence file and the resource inventory. Writes nothing. The original
// spec/tools validators rewrite VALIDATION*.txt and hard-code the Map order, so they are not used here.
import fs from 'node:fs';
import path from 'node:path';

export const SPEC_REL = 'docs/roadmap-plan/spec';
const MAP_FINAL = 'docs/roadmap-plan/roadmap-audit-2026-12-14-map-final.md';
export const LD_REASON = 'ladder competency outside spec scope; no spec decision exists';
const PLACEMENT = /^(SF|PM|AI|EV|GV)-\d\d \| \d+ \| (START|PRACTISE|DEEPEN|REFERENCE) \|/;
const VERDICT = /^[a-z0-9][a-z0-9., -]* \| (KEEP|REMOVE|REPLACE) \|/;
// Owner decision 5 (spec README): the 21 StatQuest videos stay as topic links, overriding their REMOVE verdict lines.
export const OWNER_KEEP = (id) => id.startsWith('sq-');

const lines = (file) => fs.readFileSync(file, 'utf8').split(/\r?\n/);
const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
const strip = (s) => s.replace(/\*\*/g, '').replace(/`/g, '');

export function readSpec(root) {
  const dir = path.join(root, SPEC_REL);
  const rel = (f) => `${SPEC_REL}/${f}`;
  const spec = { placements: [], removed: [], globalRemovals: [], newDefs: [], verdictLines: [], verdicts: [], header: {}, prereq: [], removedPairs: [], plmGap: [], visualNA: [], decisions: [], readmeClaims: {} };

  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith('seq-')).sort()) {
    let section = 'main';
    lines(path.join(dir, f)).forEach((raw, i) => {
      const l = raw.trim(); const at = { file: rel(f), line: i + 1 };
      if (l.startsWith('## REMOVED')) { section = 'removed'; return; }
      if (l.startsWith('## NEW')) { section = 'new'; return; }
      if (l.startsWith('## START RESOLUTION')) { section = 'override'; return; }
      if (l.startsWith('## ')) { section = 'other'; return; }
      if (section === 'removed' && /^[A-Z]{2}-\d\d \| /.test(l)) {
        const p = l.split(' | '); const ids = p[1].split(/,\s*/); const why = p.slice(2).join(' | ');
        spec.removed.push({ ...at, comp: p[0], ids, why });
        if (/^Global removals?\b/.test(why)) spec.globalRemovals.push(...ids); // "Global removal(s)" retires the resource everywhere; other REMOVED lines drop one placement
        return;
      }
      if (section === 'new' && l.startsWith('NEW:')) { const p = l.split(' | '); spec.newDefs.push({ ...at, id: p[0].slice(4), title: p[1] }); return; }
      if (!PLACEMENT.test(l)) return;
      const p = l.split(' | ');
      spec.placements.push({ ...at, section, comp: p[0], order: +p[1], pos: p[2], res: p[3].replace(/^NEW:/, ''), isNew: p[3].startsWith('NEW:') });
    });
  }

  const addendum = lines(path.join(dir, 'seq-visuals-addendum.txt'));
  let na = false;
  addendum.forEach((l, i) => {
    if (l.startsWith('# VISUAL NOT APPLICABLE')) { na = true; return; }
    if (na && l.startsWith('#')) na = false;
    const m = na && l.match(/^([A-Z]{2}-\d\d) \| (.+)$/);
    if (m) spec.visualNA.push({ file: rel('seq-visuals-addendum.txt'), line: i + 1, comp: m[1], reason: m[2] });
  });

  const tpr = lines(path.join(dir, 'topic-project-resources.txt'));
  tpr.forEach((l, i) => {
    if (!VERDICT.test(l)) return;
    const p = l.split(' | ');
    spec.verdictLines.push({ line: i + 1, ids: p[0].split(/,\s*/), verdict: p[1] });
    for (const id of p[0].split(/,\s*/)) spec.verdicts.push({ id, verdict: p[1], anchor: p[2], line: i + 1, visual: p[4] === 'Y' });
  });
  const total = tpr.join('\n').match(/The (\d+) resources used only/); const split = tpr.join('\n').match(/Totals: (\d+) KEEP \((\d+) visual\), (\d+) REMOVE/);
  spec.header = { total: total ? +total[1] : null, keep: split ? +split[1] : null, visual: split ? +split[2] : null, remove: split ? +split[3] : null };

  for (const f of fs.readdirSync(dir).filter((x) => x.startsWith('prereqs-')).sort()) {
    lines(path.join(dir, f)).forEach((l, i) => {
      const at = { file: rel(f), line: i + 1 };
      const rm = l.match(/Removed entirely.*?: ([A-Z]{2}-\d\d>[A-Z]{2}-\d\d)/); if (rm) spec.removedPairs.push({ ...at, key: rm[1] });
      const m = l.match(/^([A-Z]{2}-\d\d)>([A-Z]{2}-\d\d) \| (HARD|DOWNGRADE|REC) \| (.*)$/); if (!m) return;
      const rest = m[4].split(' | ');
      const r = { ...at, key: `${m[1]}>${m[2]}`, from: m[1], to: m[2], rec: m[3] };
      if (m[3] === 'HARD') Object.assign(r, { type: rest[0].toLowerCase(), whatBreaks: rest[1], confidence: (rest[2] || '').toLowerCase() }); else r.text = rest.join(' | ');
      spec.prereq.push(r);
    });
  }

  const plm = lines(path.join(dir, 'phases-layers-milestones.md'));
  plm.forEach((l, i) => { const m = l.match(/^([A-Z]{2}-\d\d)>([A-Z]{2}-\d\d) \| (HARD|REC) \|/); if (m) spec.plmGap.push(`${m[3]}:${m[1]}>${m[2]}`); });
  const srcIds = (s) => [...s.matchAll(/SRC-(\d\d)((?:\/\d\d)*)/g)].flatMap((m) => [m[1], ...m[2].split('/').filter(Boolean)]).map((n) => `SRC-${n}`);
  const evList = (s) => { const out = []; for (const m of s.matchAll(/SRC-(\d\d)|\b(\d\d)\b/g)) { out.push(`SRC-${m[1] || m[2]}`); } return [...new Set(out)]; };
  spec.sources = []; spec.phases = []; spec.layers = [];
  plm.forEach((l, i) => {
    const c = cells(l); const at = { file: rel('phases-layers-milestones.md'), line: i + 1 };
    if (/^\| SRC-\d\d \|/.test(l) && c.length === 6) spec.sources.push({ ...at, id: c[0], title: c[1], levelText: c[2], url: c[3], check: c[4], scope: c[5] });
    else if (/^\| \*\*\d /.test(l) && c.length === 7) { const m = c[0].match(/^\*\*(\d) (.*)\*\*$/); spec.phases.push({ ...at, id: +m[1], name: m[2], objective: c[1], exit: c[2], why: c[3], type: c[4], change: c[5], evidence: evList(c[6]) }); }
    else if (/^\| \*\*\d /.test(l) && c.length === 4) { const m = c[0].match(/^\*\*(\d) (.*)\*\*$/); spec.layers.push({ ...at, id: +m[1], name: m[2], why: c[1], doesNot: c[2], evidence: srcIds(c[3]) }); }
  });

  const readme = lines(path.join(dir, 'README.md')); let inDec = false;
  readme.forEach((l, i) => {
    if (l.startsWith('## Your decisions')) { inDec = true; return; }
    if (inDec && l.startsWith('## ')) inDec = false;
    const m = inDec && l.match(/^(\d)\. (.*)$/); if (m) spec.decisions.push({ file: rel('README.md'), line: i + 1, n: +m[1], text: strip(m[2]) });
    const c = l.match(/(\d+) hard · (\d+) downgraded · (\d+) recommended · (\d+) removed/); if (c) spec.readmeClaims = { hard: +c[1], downgraded: +c[2], recommended: +c[3], removed: +c[4], file: rel('README.md'), line: i + 1 };
    const s = l.match(/all (\d+) competencies covered/); if (s) spec.readmeClaims.competencies = +s[1];
  });

  // Layer stage of every competency, from the reviewed Map order (the same parse the build spec's author used).
  const mf = lines(path.join(root, MAP_FINAL)); spec.layerOf = {};
  for (const row of mf.filter((l) => /^\| \*\*\d /.test(l))) for (const seg of row.split('·')) {
    const lab = (seg.match(/\*([^*:]+):\*/) || [])[1]; if (!lab) continue;
    const stage = /^Foundations/.test(lab) ? 1 : /^(Product|Technical)/.test(lab) ? 2 : /^Applied/.test(lab) ? 3 : /^Evaluation/.test(lab) ? 4 : 0;
    for (const id of seg.replace(/\*[^*]*:\*/g, '').match(/\b[A-Z]{2}-\d\d\b/g) || []) spec.layerOf[id] = stage;
  }
  const moves = mf.findIndex((l) => l.startsWith('**Phase moves'));
  spec.phaseMoves = moves >= 0 ? { file: MAP_FINAL, line: moves + 1, text: strip(mf[moves]) } : null;
  return spec;
}

// ---------- resource inventory (current and target partitions) ----------
export const verdictRemoved = (spec) => new Set(spec.verdicts.filter((v) => v.verdict === 'REMOVE' && !OWNER_KEEP(v.id)).map((v) => v.id));
export const retiredTarget = (spec) => new Set([...verdictRemoved(spec), ...spec.globalRemovals]);
export const placedIds = (spec) => new Set(spec.placements.map((p) => p.res));
export const newIds = (spec) => new Set(spec.newDefs.map((n) => n.id));

// ---------- typed prerequisite records ----------
const NOTE = (r) => (r ? { file: r.file, line: r.line } : null);

// diag: the facts the evidence file and the records share (anomalies, cross-layer pairs, DEC ids), computed once.
export function pairFacts(spec, cur, rawIds) {
  const hard = new Set(), rec = new Set();
  for (const c of cur.competencies) if (rawIds.has(c.id)) { (c.prereqs || []).forEach((p) => hard.add(`${p}>${c.id}`)); (c.recommended || []).forEach((p) => rec.add(`${p}>${c.id}`)); }
  const by = new Map();
  for (const r of spec.prereq) { if (!by.has(r.key)) by.set(r.key, []); by.get(r.key).push(r); }
  const removed = new Set(spec.removedPairs.map((r) => r.key));
  const anomaly = new Map(); const downgrades = [];
  for (const [key, rs] of by) {
    if (!rs.some((r) => r.rec === 'DOWNGRADE')) continue;
    if (hard.has(key)) downgrades.push(key); else anomaly.set(key, rec.has(key) ? 'already-recommended' : 'no-such-link');
  }
  const finalHard = [...hard].filter((k) => !removed.has(k) && !(by.get(k) || []).some((r) => r.rec === 'DOWNGRADE'));
  const cross = finalHard.filter((k) => { const [a, b] = k.split('>'); return spec.layerOf[a] > spec.layerOf[b]; }).sort();
  return { hard, rec, by, removed, anomaly, downgrades: downgrades.sort(), finalHard, cross };
}

export function deriveRecords(spec, cur, rawIds, decIds) {
  const f = pairFacts(spec, cur, rawIds); const out = [];
  const keys = new Set([...f.by.keys(), ...f.removed]);
  for (const key of [...keys].sort()) {
    const rs = f.by.get(key) || []; const [from, to] = key.split('>');
    const h = rs.find((r) => r.rec === 'HARD'), d = rs.find((r) => r.rec === 'DOWNGRADE'), c = rs.find((r) => r.rec === 'REC');
    const kind = f.hard.has(key) ? 'hard' : f.rec.has(key) ? 'recommended' : 'absent';
    const gap = (r) => (r && r.file.endsWith('prereqs-D-gapfill.txt') ? 'GAPFILL' : r?.rec);
    const prov = [...rs.map((r) => ({ file: r.file, line: r.line, record: gap(r) })), ...spec.removedPairs.filter((r) => r.key === key).map((r) => ({ file: r.file, line: r.line, record: 'REMOVED-NOTE' }))];
    const rec = { id: key, from, to, population: 'spec', kind };
    const anomaly = f.anomaly.get(key);
    if (f.removed.has(key)) { rec.target = 'removed'; rec.decision = decIds.removal; }
    else if (anomaly === 'no-such-link') { rec.target = null; rec.anomaly = anomaly; rec.notes = `${d.rec} record for a pair that is in neither prereqs nor recommended: ${d.text}`; rec.decision = decIds.anomalies; }
    else if (anomaly === 'already-recommended') { rec.target = 'recommended'; rec.anomaly = anomaly; rec.benefit = c ? c.text : null; rec.benefitStatus = c ? 'documented' : 'unresolved'; rec.notes = `${d.rec} record on an already recommended pair: ${d.text}`; rec.decision = decIds.anomalies; }
    else if (d) { rec.target = 'recommended'; rec.downgradeReason = d.text; rec.benefit = c ? c.text : null; rec.benefitStatus = c ? 'documented' : 'unresolved'; }
    else if (h) { rec.target = 'hard'; rec.type = h.type; rec.whatBreaks = h.whatBreaks; rec.confidence = h.confidence; }
    else if (c) { rec.target = 'recommended'; rec.benefit = c.text; rec.benefitStatus = 'documented'; }
    else rec.target = null;
    if (rec.target === 'hard' && f.cross.includes(key)) { rec.exception = null; rec.decision = decIds.cross[key]; }
    rec.provenance = prov;
    out.push(rec);
  }
  const rawOnly = (id) => !rawIds.has(id);
  for (const c of cur.competencies.filter((x) => rawOnly(x.id)).sort((a, b) => a.id.localeCompare(b.id))) {
    const prov = [{ file: 'src/content/roadmap/ladder.json', record: 'LADDER-ARRAY' }];
    for (const [arr, kind] of [['prereqs', 'hard'], ['recommended', 'recommended']]) for (const p of [...(c[arr] || [])].sort()) out.push({ id: `${p}>${c.id}`, from: p, to: c.id, population: 'ladder-legacy', kind, target: null, legacyReason: LD_REASON, provenance: prov });
  }
  return { records: out, facts: f };
}

// ---------- evidence ----------
const VERIFY = (check) => (/not re-verified/.test(check) ? 'not-reverified' : /blocked/.test(check) ? 'blocked' : check === '\u2014' ? 'internal' : check === 'DOI' ? 'doi-verified' : /earlier/.test(check) ? 'verified-earlier' : 'verified-live');
const CONF = { high: 'high', 'medium-high': 'medium-high', medium: 'medium', low: 'low' };

export function deriveEvidence(spec, facts) {
  const decisions = []; const next = () => `DEC-${String(decisions.length + 1).padStart(3, '0')}`;
  const add = (d) => { const id = next(); decisions.push({ id, ...d }); return id; };
  const subj = { 1: 'roadmap', 2: 'AI-10>SF-01', 3: 'EV-11', 4: 'book-ddia,microsoft-rai-transparency-report-2026', 5: 'SF-01,AI-13,AI-16', 6: 'roadmap' };
  for (const d of spec.decisions) add({ kind: 'owner-decision', basis: 'owner-decision', status: 'documented-confirmed', subject: subj[d.n], decision: d.text, date: '2026-12-14', rationale: null, sourceRef: `${d.file}:${d.line}` });
  for (const v of spec.visualNA) add({ kind: 'visual-not-applicable', basis: 'design-decision', status: 'documented-not-confirmed', subject: v.comp, decision: v.reason, date: null, rationale: null, sourceRef: `${v.file}:${v.line}` });
  const pm = spec.phaseMoves;
  if (pm) for (const m of [...pm.text.matchAll(/([A-Z]{2}-\d\d) (\d) → (\d)/g)]) add({ kind: 'design-decision', basis: 'design-decision', status: 'documented-not-confirmed', subject: m[1], decision: `Phase move ${m[1]} ${m[2]} to ${m[3]}`, date: null, rationale: null, sourceRef: `${pm.file}:${pm.line}` });
  const rm = spec.removedPairs[0];
  const removal = rm ? add({ kind: 'link-decision', basis: 'design-decision', status: 'documented-not-confirmed', subject: rm.key, decision: `${rm.key} removed entirely (decided earlier)`, date: null, rationale: null, sourceRef: `${rm.file}:${rm.line}` }) : null;
  add({ kind: 'derived-fact', basis: 'derived-fact', status: 'documented-not-confirmed', subject: 'roadmap', decision: `${facts.downgrades.length} real downgrades (the README counts ${spec.readmeClaims.downgraded}, which includes ${facts.anomaly.size} anomalous records)`, date: null, rationale: null, sourceRef: 'scripts/roadmap-model-check.mjs V-COUNTS' });
  const anomalies = add({ kind: 'derived-fact', basis: 'derived-fact', status: 'documented-not-confirmed', subject: [...facts.anomaly.keys()].sort()[0], decision: `${facts.anomaly.size} anomalous DOWNGRADE records: ${[...facts.anomaly].sort().map(([k, v]) => `${k} (${v})`).join(', ')}`, date: null, rationale: null, sourceRef: 'scripts/roadmap-model-check.mjs V-COUNTS' });
  add({ kind: 'derived-fact', basis: 'derived-fact', status: 'documented-not-confirmed', subject: facts.cross[0], decision: `${facts.cross.length} final HARD links whose prerequisite sits in a later layer stage than its dependent: ${facts.cross.join(', ')}`, date: null, rationale: null, sourceRef: 'scripts/roadmap-model-check.mjs V-LAYER' });
  const cross = {};
  for (const key of facts.cross) { const r = facts.by.get(key).find((x) => x.rec === 'HARD'); cross[key] = add({ kind: 'awaiting-owner', basis: 'awaiting-owner', status: 'open', subject: key, decision: `Owner acceptance of the cross-layer HARD link ${key} (layer ${spec.layerOf[key.split('>')[0]]} before layer ${spec.layerOf[key.split('>')[1]]}) is not recorded`, date: null, rationale: null, sourceRef: `${r.file}:${r.line}` }); }
  const sources = spec.sources.map((s) => {
    const verification = VERIFY(s.check);
    return { id: s.id, title: s.title, url: /^https:\/\//.test(s.url) ? s.url : null, level: s.levelText.slice(0, 2), verification, checkedOn: verification === 'verified-live' || verification === 'doi-verified' ? '2026-12-14' : null, scope: s.scope, evidenceConfidence: null };
  });
  const split = (s) => s.split(' · ').map((x) => x.trim()).filter(Boolean);
  const keyOf = { 1: 'foundations', 2: 'product-technical', 3: 'applied', 4: 'evaluation-governance' };
  const layers = spec.layers.map((l) => ({ id: l.id, key: keyOf[l.id], name: l.name, parallelGroup: l.id === 2 ? 'product-technical' : l.id === 4 ? 'evaluation-governance' : null, why: l.why, doesNotClaim: split(l.doesNot), evidence: l.evidence }));
  const phases = spec.phases.map((p) => { const [t, c] = p.type.split(' · '); return { id: p.id, objective: p.objective, exitCapabilities: split(p.exit), whyHere: p.why, decisionType: /judgement/i.test(t) ? 'judgement' : /mixed/i.test(t) ? 'mixed' : 'evidence-supported', decisionConfidence: CONF[c.trim()], wouldChangeIf: p.change, evidence: p.evidence }; });
  return { decisionIds: { removal, anomalies, cross }, evidence: { version: 1, meta: { specApplied: false }, sources, layers, phases, decisions } };
}

// Both derivations in one call, in the order they depend on each other (the DEC ids are needed by the records).
export function deriveAll(spec, cur, raw) {
  const rawIds = new Set(raw.competencies.map((c) => c.id));
  const facts = pairFacts(spec, cur, rawIds);
  const { decisionIds, evidence } = deriveEvidence(spec, facts);
  const { records } = deriveRecords(spec, cur, rawIds, decisionIds);
  return { prerequisites: { version: 1, records }, evidence, facts };
}

// ---------- discrepancies between the spec's own statements and what it contains ----------
export function discrepancies(spec, cur, facts) {
  const out = [];
  const R = spec.readmeClaims;
  out.push({ id: 'D-DOWNGRADE-COUNT', source: `${R.file}:${R.line}`, countingMethod: 'DOWNGRADE records on pairs that are hard in the data', subject: `README says ${R.downgraded}; ${facts.downgrades.length} real downgrades plus anomalous records ${[...facts.anomaly.keys()].sort().join(', ')}` });
  out.push({ id: 'D-CROSS-LAYER', source: 'docs/roadmap-plan/roadmap-audit-2026-12-14-map-final.md', countingMethod: 'final HARD links, layer of prerequisite later than layer of dependent', subject: facts.cross.join(', ') });
  const expanded = spec.verdicts.length; const raw = spec.verdictLines.length;
  out.push({ id: 'D-VERDICT-TOTAL', source: 'docs/roadmap-plan/spec/topic-project-resources.txt', countingMethod: `header ${spec.header.total} vs ${raw} raw lines expanded to ${expanded} ids`, subject: `${expanded - spec.header.total} extra verdict id: the header counts resources in no Learn list; the file also lists a resource that is in one` });
  out.push({ id: 'D-VERDICT-SPLIT', source: 'docs/roadmap-plan/spec/topic-project-resources.txt', countingMethod: `header ${spec.header.keep} KEEP / ${spec.header.remove} REMOVE vs ${spec.verdicts.filter((v) => v.verdict === 'KEEP').length} / ${spec.verdicts.filter((v) => v.verdict === 'REMOVE').length} after expanding grouped lines`, subject: 'KEEP/REMOVE split in the header' });
  const inLearn = new Set(cur.competencies.flatMap((c) => c.learn.map((l) => l.res)));
  const placed = placedIds(spec);
  out.push({ id: 'D-KEEP-PLACED', source: 'docs/roadmap-plan/spec/topic-project-resources.txt', countingMethod: 'KEEP verdict ids that a spec sequence places or a Learn list holds', subject: spec.verdicts.filter((v) => v.verdict === 'KEEP' && (placed.has(v.id) || inLearn.has(v.id))).map((v) => v.id).sort().join(', ') });
  const gap = spec.prereq.filter((r) => r.file.endsWith('prereqs-D-gapfill.txt')).map((r) => `${r.rec}:${r.key}`);
  out.push({ id: 'D-GAPFILL', source: 'docs/roadmap-plan/spec/prereqs-D-gapfill.txt', countingMethod: `${gap.length} records vs ${spec.plmGap.length} in phases-layers-milestones.md`, subject: gap.filter((k) => !spec.plmGap.includes(k)).join(', ') });
  out.push({ id: 'D-SRC-UNVERIFIED', source: 'docs/roadmap-plan/spec/phases-layers-milestones.md', countingMethod: 'source registry rows marked not re-verified or blocked', subject: spec.sources.filter((s) => /not re-verified|blocked/.test(s.check)).map((s) => s.id).join(', ') });
  const specN = new Set(Object.keys(spec.layerOf)).size;
  out.push({ id: 'D-COMPETENCY-COUNT', source: `${R.file}:${R.line}`, countingMethod: 'competencies in the app vs the spec', subject: `spec covers ${specN}, the app holds ${cur.competencies.length} (3 ladder competencies are outside the spec)` });
  return out.sort((a, b) => a.id.localeCompare(b.id));
}
