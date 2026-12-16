// Batch 2 generator: applies the roadmap build spec (docs/roadmap-plan/spec) to src/content/roadmap/curriculum.json and unit-keys.lock.json.
// Deterministic and idempotent: it reads the spec, the reviewed inputs in docs/roadmap-plan/batch-2 and the frozen Batch 1 pair snapshot, and
// rebuilds every field it owns from them, so running it twice gives identical bytes.
//   node scripts/roadmap-apply-spec.mjs            print the summary, write nothing
//   node scripts/roadmap-apply-spec.mjs --write    write curriculum.json and unit-keys.lock.json
//   node scripts/roadmap-apply-spec.mjs --check    fail (exit 1) if the files differ from the generated output
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { parseSequences, finalPlacements } from './lib/spec-sequence.mjs';
import { readSpec, retiredTarget, readPre, pairFacts, deriveAll } from './lib/spec-parse.mjs';

const CUR = 'src/content/roadmap/curriculum.json', LOCK = 'src/content/roadmap/unit-keys.lock.json';
const B2 = 'docs/roadmap-plan/batch-2';
const TIER = { START: 'core', PRACTISE: 'recommended', DEEPEN: 'optional', REFERENCE: 'reference' }; // the fields the app still reads (compat)
export const NIST_NOTE = 'Draft successor (SI RMF 2.0) out for comment; this roadmap uses the final 1.0 until 2.0 is final.';
const NIST_RES = new Set(['nist-ai-rmf', 'nist-ai-rmf-playbook']);
const NIST_COMPS = new Set(['SF-04', 'GV-01', 'GV-03', 'GV-05', 'GV-07', 'GV-08', 'EV-16']);
// The register's type mapping for the NEW lines (decision-register.md, ruling e). MITRE ATLAS is doc, not tool.
const TYPE_MAP = { 'interactive guide': 'interactive', documentation: 'doc', PDF: 'doc', 'knowledge base': 'doc' };
const norm = (t) => t.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').replace(/\b(and|the|a)\b/g, ' ').replace(/\s+/g, ' ').trim();
const readJson = (root, f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));

// The live check of 15 Dec 2026: the generator writes status "current" only for an id this table lists as OK.
export function liveChecked(root) {
  const ok = new Map(); const f = path.join(root, B2, 'live-check-2026-12-15.md');
  for (const l of fs.readFileSync(f, 'utf8').split(/\r?\n/)) { const m = l.match(/^\| ([a-z0-9-]+) \| (\S+) \| (\w+) \|/); if (m && m[3] === 'OK') ok.set(m[1], m[2]); }
  return { date: '2026-12-15', ok };
}

export function build(root = process.cwd()) {
  const raw = readJson(root, CUR); const pre = readPre(root);
  const keysFile = readJson(root, `${B2}/section-keys.json`); const KEYS = keysFile.resources;
  const spec = readSpec(root); const seq = parseSequences(root); const { by } = finalPlacements(seq);
  const retired = retiredTarget(spec); const live = liveChecked(root);
  const report = { warnings: [] };

  // ---- sections: which resources are sectioned, with which keys
  const all = Object.values(by).flat(); const g = {}; all.forEach((x) => (g[x.res] ||= []).push(x));
  const keyOf = new Map(); const sectionsOf = {};
  for (const [res, ps] of Object.entries(g)) {
    if (ps.length < 2) continue;
    const table = KEYS[res];
    if (table) {
      const occ = {};
      ps.forEach((x) => { occ[x.comp] = (occ[x.comp] || 0) + 1; const ref = occ[x.comp] > 1 ? `${x.comp}#${occ[x.comp]}` : x.comp; const k = table[ref]; if (!k) throw new Error(`no section key for ${res} ${ref}`); keyOf.set(x, k); });
      const urls = keysFile.sectionUrls?.[res] || {};
      sectionsOf[res] = [...new Set(Object.values(table))].map((k) => ({ key: k, title: ps.find((x) => keyOf.get(x) === k).scope, ...(urls[k] ? { url: urls[k] } : {}) }));
    } else if (new Set(ps.map((x) => norm(x.scope))).size > 1 && !keysFile.wholeMerges.includes(res)) throw new Error(`${res}: distinct scopes, no keys and not a recorded whole-resource merge`);
  }
  for (const k of Object.keys(KEYS)) if (!g[k] || g[k].length < 2) throw new Error(`section-keys.json lists ${k}, which is not placed more than once`);

  // ---- resources: retire, section, add the NEW ones from the spec lines, the reviewed why sentences and the live check
  const have = new Map(raw.resources.map((r) => [r.id, r]));
  const fresh = seq.newDefs.map((n) => {
    if (!spec.whyOf[n.id]) throw new Error(`no reviewed why sentence for ${n.id} in ${B2}/new-resource-why.md`);
    const type = TYPE_MAP[n.type] || n.type; const ok = live.ok.has(n.id);
    if (ok && live.ok.get(n.id) !== n.url) throw new Error(`${n.id}: the live check loaded ${live.ok.get(n.id)}, not the spec url ${n.url}`);
    const r = { id: n.id, title: n.title, provider: n.provider, url: n.url, type, cost: n.cost, why: spec.whyOf[n.id], status: ok ? 'current' : 'unchecked', source: n.url, verified: ok ? live.date : null };
    if (n.note) r.note = n.note; return r;
  });
  const freshIds = new Set(fresh.map((r) => r.id));
  const resources = raw.resources.filter((r) => !retired.has(r.id) && !freshIds.has(r.id)).map(({ sections: _s, ...r }) => (sectionsOf[r.id] ? { ...r, sections: sectionsOf[r.id] } : r)).concat(fresh);
  report.resources = { before: raw.resources.length, retired: [...retired].filter((id) => have.has(id)).length, added: fresh.length, after: resources.length, sectioned: Object.keys(sectionsOf).length, sections: Object.values(sectionsOf).reduce((a, s) => a + s.length, 0) };

  // ---- arrays from the frozen pair snapshot and the spec records
  const rawIds = new Set(pre ? Object.keys(pre.competencies) : []);
  const f = pairFacts(spec, { competencies: raw.competencies }, rawIds, pre);
  const downgrade = new Set(f.downgrades), removed = f.removed;
  const specHard = spec.prereq.filter((r) => r.rec === 'HARD').map((r) => r.key);
  const derived = deriveAll(spec, { competencies: raw.competencies }, { competencies: raw.competencies }, pre);
  const visualDec = Object.fromEntries(derived.evidence.decisions.filter((d) => d.kind === 'visual-not-applicable').map((d) => [d.subject, d.id]));

  const competencies = raw.competencies.map((c) => {
    const list = by[c.id]; if (!list) throw new Error(`no placements for ${c.id}`);
    const lr = spec.layerRank[c.id]; if (!lr) throw new Error(`${c.id} is not in the Map-final phase table`);
    const oldBy = new Map(c.learn.map((l) => [l.res, l]));
    const learn = list.map((x, i) => {
      const old = oldBy.get(x.res); let { scope, purpose } = x;
      if (x.src === 'swap-start') scope = x.overrideScope; // the START RESOLUTION line names the scope of the new START (seq-PM.txt:175)
      if (x.addendum) { if (x.addendum.sectionUpdated) { scope = x.addendum.scope; purpose = x.addendum.purpose; } else scope = `${scope}; visual: ${x.addendum.scope}`; }
      const e = { res: x.res }; const k = keyOf.get(x); if (k) e.section = k;
      Object.assign(e, { position: x.pos, order: i + 1, scope, purpose, visual: x.visual, tier: TIER[x.pos], use: scope });
      if (old?.free) e.free = old.free;
      if (NIST_RES.has(x.res) && NIST_COMPS.has(x.comp)) e.note = NIST_NOTE;
      return e;
    });
    const trim = (t) => (t || []).map((n) => { const { res: _r, kids: _k, ...rest } = n; return { ...rest, ...(n.res ? { res: n.res.filter((r) => !retired.has(r.id || r)) } : {}), ...(n.kids ? { kids: trim(n.kids) } : {}) }; });
    const p = pre.competencies[c.id]; if (!p) throw new Error(`${c.id} is not in ${'scripts/fixtures/pre-batch2-pairs.json'}`);
    const prereqs = p.prereqs.filter((q) => !downgrade.has(`${q}>${c.id}`) && !removed.has(`${q}>${c.id}`));
    for (const k of specHard) { const [a, b] = k.split('>'); if (b === c.id && !prereqs.includes(a)) prereqs.push(a); }
    const recommended = p.recommended.slice(); for (const q of p.prereqs) if (downgrade.has(`${q}>${c.id}`) && !recommended.includes(q)) recommended.push(q);
    const phase = lr.phase; let levels = c.levels;
    if (levels) { const L = {}; for (const [k, v] of Object.entries(levels)) { const kk = Math.max(+k, phase); L[kk] = Math.max(L[kk] || 0, v); } levels = L; }
    const out = {};
    for (const [k, v] of Object.entries(c)) {
      if (k === 'phase') { out.phase = phase; out.layer = lr.layer; out.rank = lr.rank; }
      else if (k === 'layer' || k === 'rank' || k === 'visualDecision') continue;
      else if (k === 'learn') out.learn = learn; else if (k === 'prereqs') out.prereqs = prereqs; else if (k === 'recommended') out.recommended = recommended;
      else if (k === 'levels') { if (levels) out.levels = levels; } else if (k === 'tree') out.tree = trim(v); else out[k] = v;
    }
    if (!learn.some((l) => l.visual)) { if (!visualDec[c.id]) report.warnings.push(`${c.id}: no visual placement and no visual-not-applicable decision`); else out.visualDecision = visualDec[c.id]; }
    return out;
  });
  const projects = raw.projects.map((q) => (q.id === 'P4' ? { ...q, phase: 5 } : q)); // register g: P4 follows EV-13 into phase 5
  const curriculum = { ...raw, resources, competencies, projects };

  const old = (() => { try { return readJson(root, LOCK); } catch { return { version: 1, resources: {} }; } })();
  const lock = { version: 1, resources: Object.fromEntries(Object.entries({ ...Object.fromEntries(Object.entries(old.resources || {}).filter(([id]) => !sectionsOf[id])), ...Object.fromEntries(Object.entries(sectionsOf).map(([id, s]) => [id, { active: s.map((x) => x.key), retired: old.resources?.[id]?.retired || [] }])) }).sort(([a], [b]) => (a < b ? -1 : 1))) };
  report.placements = all.length;
  return { curriculum, lock, report, derived, by, seq, spec };
}

// The existing curriculum.json uses 1-space JSON; keep the file's line endings so a rerun never changes bytes.
export function serialise(o, eol) { return JSON.stringify(o, null, 1).replace(/\n/g, eol) + eol; }
export const lockText = (lock, eol) => JSON.stringify(lock, null, 2).replace(/\n/g, eol) + eol;
const eolOf = (f) => (fs.existsSync(f) && /\r\n/.test(fs.readFileSync(f, 'utf8')) ? '\r\n' : '\n');
export const sha = (s) => createHash('sha256').update(s).digest('hex');

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = process.cwd(); const { curriculum, lock, report } = build(root);
  const ceol = eolOf(path.join(root, CUR)), leol = eolOf(path.join(root, LOCK));
  const outs = [[CUR, serialise(curriculum, ceol)], [LOCK, lockText(lock, leol)]];
  const same = outs.every(([f, t]) => fs.existsSync(path.join(root, f)) && fs.readFileSync(path.join(root, f), 'utf8') === t);
  console.log(JSON.stringify(report.resources), `placements ${report.placements}`, report.warnings.length ? `warnings: ${report.warnings.join('; ')}` : '', same ? 'unchanged' : 'differs');
  if (process.argv.includes('--write')) { for (const [f, t] of outs) fs.writeFileSync(path.join(root, f), t); console.log('wrote', outs.map(([f]) => f).join(', '), outs.map(([, t]) => sha(t).slice(0, 12)).join(' ')); }
  else if (process.argv.includes('--check') && !same) { console.error('generator drift: curriculum.json or unit-keys.lock.json differs from the generated output; run node scripts/roadmap-apply-spec.mjs --write'); process.exit(1); }
}
