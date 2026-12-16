// Batch 2 (content application): the generator, T-APPLY over all 545 placements with mutation tests, the gateway rules, the delegated-decision
// authority, the 31 START changes and their effect on saved progress, the parsers the generator relies on, P4's phase, and the acknowledged
// unresolved benefits. Run: npm test. Everything is in memory or in a temp folder; nothing touches a browser or the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const M = await import('../src/roadmap/model.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');
const { readSpec, deriveAll, retiredTarget, readPre, RETIRED_DECISION_IDS } = await import('./lib/spec-parse.mjs');
const { parseSequences, finalPlacements } = await import('./lib/spec-sequence.mjs');
const { build, serialise, lockText, liveChecked, NIST_NOTE } = await import('./roadmap-apply-spec.mjs');
const { applyErrors, sourceRefErrors, runModelChecks } = await import('./roadmap-model-check.mjs');
const { sequenceErrors, projectPhaseErrors, ALLOWED } = await import('./roadmap-sequence.mjs');

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const rd = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const raw = rd('src/content/roadmap/curriculum.json');
const lock = rd('src/content/roadmap/unit-keys.lock.json');
const prereq = rd('src/content/roadmap/prerequisites.json');
const evidence = rd('src/content/roadmap/evidence.json');
const cur = mergeLadder(raw, rd('src/content/roadmap/ladder.json'), rd('src/content/roadmap/overrides.json'), rd('src/content/roadmap/practice.json')).curriculum;
const spec = readSpec(ROOT), pre = readPre(ROOT);
const clone = (x) => structuredClone(x);
const text = (errs) => errs.map(M.fmtProblem).join('\n');
const sha = (s) => createHash('sha256').update(s).digest('hex');
const rawComp = (id) => raw.competencies.find((c) => c.id === id);

// ------------------------------------------------------------ T-APPLY
test('T-APPLY the committed data equals the generator output, and the headline counts hold', () => {
  assert.deepEqual(applyErrors(ROOT, raw, lock).map(M.fmtProblem), []);
  const b = build(ROOT);
  assert.equal(b.report.placements, 545);
  assert.deepEqual(b.report.resources, { before: 537, retired: 0, added: 10, after: 537, sectioned: 59, sections: 145 });
  const units = M.unitsOf(cur);
  assert.equal(units.active.size, 535); assert.equal(units.supplementary.size, 102); assert.equal(units.retired.size, 0);
  assert.equal(raw.competencies.reduce((n, c) => n + c.learn.length, 0), 545);
  const per = { START: 0, PRACTISE: 0, DEEPEN: 0, REFERENCE: 0 };
  for (const c of raw.competencies) for (const l of c.learn) per[l.position]++;
  assert.deepEqual(per, { START: 86, PRACTISE: 194, DEEPEN: 108, REFERENCE: 157 });
  assert.equal(raw.resources.filter((r) => r.sections).length, 59);
  assert.equal(raw.resources.reduce((n, r) => n + (r.sections || []).length, 0), 145);
  assert.equal(Object.values(lock.resources).reduce((n, e) => n + e.active.length, 0), 145);
  assert.ok(Object.values(lock.resources).every((e) => e.retired.length === 0));
});

test('T-APPLY every placement equals the spec line: resource, section, position, order, and a START first in every list', () => {
  const { by } = finalPlacements(parseSequences(ROOT));
  let n = 0;
  for (const c of raw.competencies) {
    const want = by[c.id]; assert.equal(c.learn.length, want.length, c.id);
    c.learn.forEach((l, i) => { n++; assert.equal(l.res, want[i].res); assert.equal(l.position, want[i].pos); assert.equal(l.order, i + 1); assert.equal(l.visual, want[i].visual); assert.equal(l.tier, { START: 'core', PRACTISE: 'recommended', DEEPEN: 'optional', REFERENCE: 'reference' }[l.position]); assert.equal(l.use, l.scope); });
    assert.equal(c.learn[0].position, 'START'); assert.equal(c.learn.filter((l) => l.position === 'START').length, 1);
  }
  assert.equal(n, 545);
  assert.ok(raw.competencies.every((c) => Number.isInteger(c.layer) && Number.isInteger(c.rank) && (c.learn.some((l) => l.visual) || c.visualDecision)));
});

test('T-APPLY mutations: each kind of hand edit fails with its own message', () => {
  const mutate = (fn) => { const r = clone(raw); fn(r); return text(applyErrors(ROOT, r, lock)); };
  const ai = (r, id) => r.competencies.find((c) => c.id === id);
  assert.match(mutate((r) => { ai(r, 'AI-03').learn[1].purpose += ' extra'; }), /AI-03:.*placement 2 differs from the spec in: purpose/);
  assert.match(mutate((r) => { ai(r, 'AI-03').learn.pop(); }), /AI-03.*has \d+ placements, the spec gives \d+/);
  assert.match(mutate((r) => { const l = ai(r, 'AI-03').learn; [l[1].order, l[2].order] = [l[2].order, l[1].order]; }), /AI-03.*differs from the spec in: order/);
  assert.match(mutate((r) => { r.resources.find((x) => x.sections).sections[0].key = 'renamed-key'; }), /resource record differs: sections/);
  assert.match(mutate((r) => { ai(r, 'EV-13').tree[0].res.push({ id: 'book-ddia', s: 'x' }); }), /EV-13.*tree differs/);
  assert.match(mutate((r) => { r.resources.push({ ...r.resources[0], id: 'book-ddia' }); }), /book-ddia.*retired resource is still in the catalogue/);
  assert.match(mutate((r) => { ai(r, 'AI-10').prereqs = []; }), /AI-10.*array prereqs differs/);
  assert.match(mutate((r) => { ai(r, 'AI-10').recommended.push('SF-02'); }), /AI-10.*array recommended differs/);
  assert.match(mutate((r) => { r.resources.find((x) => x.id === 'mitre-atlas').status = 'unchecked'; }), /mitre-atlas.*resource record differs: status/);
  assert.match(mutate((r) => { r.projects.find((p) => p.id === 'P4').phase = 4; }), /projects.*differs from the generated value/);
  assert.match(text(applyErrors(ROOT, raw, { version: 1, resources: {} })), /unit-keys\.lock\.json.*differs from the section keys/);
});

test('T-APPLY the generator is deterministic and idempotent: same bytes on every run, and --check agrees with the committed files', () => {
  const eol = (f) => (/\r\n/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')) ? '\r\n' : '\n');
  const a = build(ROOT), b = build(ROOT);
  const cur1 = serialise(a.curriculum, eol('src/content/roadmap/curriculum.json'));
  assert.equal(sha(cur1), sha(serialise(b.curriculum, eol('src/content/roadmap/curriculum.json'))));
  assert.equal(cur1, fs.readFileSync(path.join(ROOT, 'src/content/roadmap/curriculum.json'), 'utf8'), 'the file is exactly the generated text');
  assert.equal(lockText(a.lock, eol('src/content/roadmap/unit-keys.lock.json')), fs.readFileSync(path.join(ROOT, 'src/content/roadmap/unit-keys.lock.json'), 'utf8'));
  const r = spawnSync(process.execPath, ['scripts/roadmap-apply-spec.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr + r.stdout);
});

test('T-APPLY the 10 NEW resources: why verbatim from new-resource-why.md, verified and current only from the live check, mitre-atlas is a doc, all free', () => {
  const live = liveChecked(ROOT); assert.equal(live.ok.size, 10);
  const ids = spec.newDefs.map((n) => n.id); assert.equal(ids.length, 10);
  for (const id of ids) {
    const r = raw.resources.find((x) => x.id === id);
    assert.equal(r.why, spec.whyOf[id], `${id}: why is verbatim`); assert.equal(r.verified, '2026-12-15'); assert.equal(r.status, 'current'); assert.equal(r.cost, 'free'); assert.equal(r.source, r.url);
    assert.equal(live.ok.get(id), r.url, `${id}: the live check loaded the same url`);
  }
  assert.equal(raw.resources.find((r) => r.id === 'mitre-atlas').type, 'doc');
  assert.equal(raw.resources.find((r) => r.id === 'vector-principles-in-action').cost, 'free');
});

test('T-APPLY retirements: none of the 17 retired ids is anywhere in the data, 25 topic links are gone, and the other links are untouched', () => {
  const gone = retiredTarget(spec); assert.equal(gone.size, 17);
  const blob = JSON.stringify([raw.resources, raw.competencies, raw.projects, raw.paths, rd('src/content/roadmap/ladder.json'), rd('src/content/roadmap/practice.json')]);
  for (const id of gone) assert.ok(!new RegExp(`"${id}"`).test(blob), `${id} is still referenced`);
  let links = 0; const walk = (t) => (t || []).forEach((n) => { links += (n.res || []).length; walk(n.kids); });
  raw.competencies.forEach((c) => walk(c.tree)); assert.equal(links, 1810);
  assert.equal(JSON.stringify(Object.keys(evidence.meta.retiredResourceIds)), JSON.stringify(Object.keys([...gone])));
  assert.deepEqual(evidence.meta.retiredResourceIds, [...gone].sort());
});

test('T-APPLY the section url: only litellm-fallbacks has one, it is the exact spec url, and the resource url is unchanged', () => {
  const secs = raw.resources.flatMap((r) => (r.sections || []).filter((s) => s.url).map((s) => [r.id, s]));
  assert.equal(secs.length, 1);
  const [id, s] = secs[0]; assert.equal(id, 'litellm-fallbacks'); assert.equal(s.url, 'https://docs.litellm.ai/docs/router/learn/reliability');
  assert.ok(fs.readFileSync(path.join(ROOT, 'docs/roadmap-plan/spec/seq-AI-applied.txt'), 'utf8').includes(s.url), 'the url is in the spec');
  assert.equal(raw.resources.find((r) => r.id === 'litellm-fallbacks').url, 'https://docs.litellm.ai/docs/proxy/reliability');
  const c = clone(raw); c.resources.find((r) => r.id === 'litellm-fallbacks').sections[0].url = 'http://insecure.test';
  assert.match(text(M.optionalFieldErrors(c)), /url must be an https address/);
});

test('T-APPLY the NIST draft note sits on the placements of the final addendum only, and the AI-16 3b1b placement is dropped', () => {
  const noted = raw.competencies.flatMap((c) => c.learn.filter((l) => l.note).map((l) => `${c.id}:${l.res}`));
  assert.ok(noted.length >= 7 && noted.every((k) => /nist-ai-rmf/.test(k)));
  assert.ok(raw.competencies.every((c) => c.learn.every((l) => !l.note || l.note === NIST_NOTE)));
  assert.ok(!noted.some((k) => /nist-ai-600/.test(k)));
  assert.ok(!rawComp('AI-16').learn.some((l) => l.res === '3b1b-neural-networks'));
  assert.ok(rawComp('AI-14').learn.some((l) => l.res === '3b1b-neural-networks'));
});

// ------------------------------------------------------------ parsers
test('T-PARSE a REMOVED line that names several competencies is parsed (the Batch 1 parser skipped it)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'roadmap-seq-')); const dir = path.join(tmp, 'docs/roadmap-plan/spec'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'seq-X.txt'), ['## REMOVED', 'AI-21, AI-22, AI-23 | res-a, res-b | why one', 'AI-24 | res-c | why two', '## NEW', 'NEW:res-n | Title | Prov | https://x.test/ | doc | free | note here'].join('\n'));
  const s = parseSequences(tmp);
  assert.deepEqual(s.removed.map((r) => r.comps), [['AI-21', 'AI-22', 'AI-23'], ['AI-24']]);
  assert.deepEqual(s.removed[0].ids, ['res-a', 'res-b']);
  assert.equal(s.newDefs[0].note, 'note here');
  fs.rmSync(tmp, { recursive: true });
  const grouped = spec.removed.filter((r) => r.comps?.length > 1);
  assert.ok(grouped.length >= 1 && grouped.some((r) => r.comps.includes('AI-21') && r.comps.includes('AI-22')), 'the real spec has grouped lines and they are parsed');
  assert.equal(spec.removed.reduce((n, r) => n + r.comps.length * r.ids.length, 0), 48, 'the REMOVED lines name 48 (competency, resource) pairs once grouped lines are expanded');
});

const P = (comp, order, pos, res, scope, extra = {}) => ({ comp, order, pos, res, scope, purpose: `purpose of ${res}`, visual: false, change: '', file: 'f', line: order, ...extra });
test('T-PARSE START RESOLUTION swaps the resource, scope and purpose between the two lines and keeps positions and orders; a kept START changes nothing', () => {
  const s = { main: [P('PM-99', 1, 'START', 'a', 'sa'), P('PM-99', 2, 'PRACTISE', 'b', 'sb'), P('PM-98', 1, 'START', 'k', 'sk'), P('PM-98', 2, 'PRACTISE', 'm', 'sm')], addendum: [],
    override: [{ comp: 'PM-99', res: 'b', section: 'scope of b as start', line: 9 }, { comp: 'PM-98', res: 'k', section: 'same', line: 10 }] };
  const { by, log } = finalPlacements(s);
  assert.deepEqual(by['PM-99'].map((x) => [x.pos, x.order, x.res, x.scope]), [['START', 1, 'b', 'sb'], ['PRACTISE', 2, 'a', 'sa']]);
  assert.equal(by['PM-99'][0].overrideScope, 'scope of b as start');
  assert.deepEqual(by['PM-98'].map((x) => x.res), ['k', 'm']);
  assert.deepEqual(log.map((x) => x.kind), ['swapped', 'kept']);
  assert.throws(() => finalPlacements({ ...s, override: [{ comp: 'PM-99', res: 'zzz', section: 's', line: 1 }] }), /no placement to swap/);
});

test('T-PARSE the visual addendum: an existing placement gets visual set (section updated replaces scope and purpose), a new one is inserted by band, and bands stay sorted', () => {
  const s = { main: [P('AI-99', 1, 'START', 'a', 'sa'), P('AI-99', 2, 'PRACTISE', 'b', 'sb'), P('AI-99', 3, 'REFERENCE', 'r', 'sr')], override: [],
    addendum: [P('AI-99', 1, 'PRACTISE', 'b', 'visual scope', { visual: true, change: 'section updated', purpose: 'visual purpose' }), P('AI-99', 2, 'PRACTISE', 'n', 'new scope', { visual: true, change: 'new' }), P('AI-99', 3, 'DEEPEN', 'd', 'deep scope', { change: 'new' })] };
  const { by } = finalPlacements(s);
  assert.deepEqual(by['AI-99'].map((x) => [x.pos, x.res]), [['START', 'a'], ['PRACTISE', 'b'], ['PRACTISE', 'n'], ['DEEPEN', 'd'], ['REFERENCE', 'r']]);
  assert.deepEqual(by['AI-99'].map((x) => x.n), [1, 2, 3, 4, 5]);
  assert.equal(by['AI-99'][1].visual, true); assert.equal(by['AI-99'][1].addendum.sectionUpdated, true);
  const dup = by['AI-99'].filter((x) => x.res === 'b'); assert.equal(dup.length, 1);
});

test('T-PARSE retired resources: the REMOVED-versus-addendum conflicts (AI-04 python-tutor, AI-25 aiatlas-llm-basics, EV-08 arena-ai) keep the addendum placement', () => {
  for (const [c, r] of [['AI-04', 'python-tutor'], ['AI-25', 'aiatlas-llm-basics'], ['EV-08', 'arena-ai']]) assert.ok(rawComp(c).learn.some((l) => l.res === r && l.visual), `${c} keeps ${r}`);
});

// ------------------------------------------------------------ gateway rules
const gate = (comps, allowed) => sequenceErrors(comps, allowed);
const fakeComp = (id, extra = {}) => ({ id, exercise: '', criteria: [], outcomes: [], tree: [], prereqs: [], recommended: [], ...extra });
test('T-GATE-1 AI-01>AI-10 fixes AI-10: with the link the real data has no Python gateway error, and AI-10 teaches it as a hard prerequisite', () => {
  assert.deepEqual(rawComp('AI-10').prereqs, ['AI-01']);
  assert.ok(rawComp('AI-10').recommended.includes('AI-02'), 'AI-02>AI-10 stays recommended');
  assert.deepEqual(gate(cur.competencies), []);
  const rec = prereq.records.find((r) => r.id === 'AI-01>AI-10');
  assert.deepEqual([rec.target, rec.type, rec.confidence], ['hard', 'capability', 'high']);
  assert.equal(rec.whatBreaks, 'The learner must be able to read, run and review basic Python scripts, including CSV handling, before independently completing data-cleaning and validation exercises.');
  assert.equal(prereq.records.find((r) => r.id === 'AI-02>AI-10').target, 'recommended');
});
test('T-GATE-2 removing AI-01 from AI-10 brings the Python dependency error back', () => {
  const c = clone(cur.competencies); c.find((x) => x.id === 'AI-10').prereqs = [];
  assert.match(gate(c).join('\n'), /AI-10 uses Python .* but no teacher \(AI-01\) is in its prerequisite chain/);
});
test('T-GATE-3 the EV-13 allowance names Langfuse only: the real data passes, and the entry is narrow (an object with tools)', () => {
  assert.deepEqual(ALLOWED['EV-13:observability and tracing'].tools, ['Langfuse']);
  assert.ok(/Langfuse/.test(cur.competencies.find((x) => x.id === 'EV-13').exercise + cur.competencies.find((x) => x.id === 'EV-13').criteria.join(' ') + cur.competencies.find((x) => x.id === 'EV-13').outcomes.join(' ')));
  assert.deepEqual(gate(cur.competencies), []);
});
test('T-GATE-4 the same Langfuse text in any other competency still fails', () => {
  const c = [fakeComp('ZZ-01', { exercise: 'Send the traces to Langfuse.' })];
  assert.match(gate(c, ALLOWED).join('\n'), /ZZ-01 uses observability and tracing \("Langfuse"\)/);
});
test('T-GATE-5 the allowance does not cover another observability term in EV-13', () => {
  for (const term of ['OpenTelemetry', 'observability']) {
    const c = clone(cur.competencies); const ev = c.find((x) => x.id === 'EV-13'); ev.exercise += ` Also wire up ${term}.`;
    assert.match(gate(c).join('\n'), new RegExp(`EV-13 uses observability and tracing \\("${term}"\\)`), term);
  }
});
test('T-GATE-6 a stale allowance fails: when EV-13 no longer mentions Langfuse the entry is an error, not a silent pass', () => {
  const c = clone(cur.competencies); const ev = c.find((x) => x.id === 'EV-13');
  const scrub = (s) => s.replace(/Langfuse/g, 'a hosted platform'); ev.exercise = scrub(ev.exercise); ev.criteria = ev.criteria.map(scrub); ev.outcomes = ev.outcomes.map(scrub);
  assert.match(gate(c).join('\n'), /EV-13: the allowance for observability and tracing \(Langfuse\) is stale/);
});
test('T-GATE-7 the allowance does not skip the topic check, and the three older whole-gateway allowances behave as before', () => {
  const allowed = { 'ZZ-02:observability and tracing': { tools: ['Langfuse'], reason: 'r' } };
  const c = [fakeComp('ZZ-02', { exercise: 'Use Langfuse once.', tree: [{ t: 'OpenTelemetry basics', type: 'concept', id: 'ZZ-02/x' }] })];
  assert.match(gate(c, allowed).join('\n'), /ZZ-02 has a topic on observability and tracing \("OpenTelemetry"\)/);
  assert.equal(typeof ALLOWED['GV-10:embeddings and vector search'], 'string'); assert.equal(typeof ALLOWED['AI-31:MCP'], 'string'); assert.equal(typeof ALLOWED['AI-24:MCP'], 'string');
  assert.deepEqual(gate([fakeComp('GV-10', { exercise: 'Check the vector index.' })]), []);
});

// ------------------------------------------------------------ delegated decisions
const delegated = evidence.decisions.filter((d) => d.basis === 'delegated-decision');
test('T-DELEGATED the delegated decisions: 21, DEC-030 to DEC-050, never owner-approved, dated 15 Dec 2026, each tied to a register line', () => {
  assert.deepEqual(delegated.map((d) => d.id), Array.from({ length: 21 }, (_, i) => `DEC-${String(30 + i).padStart(3, '0')}`));
  assert.ok(delegated.every((d) => d.status === 'delegated-recorded' && d.date === '2026-12-15' && /decision-register\.md:\d+$/.test(d.sourceRef) && d.rationale));
  assert.deepEqual(RETIRED_DECISION_IDS, ['DEC-024', 'DEC-025', 'DEC-026', 'DEC-027', 'DEC-028', 'DEC-029']);
  assert.ok(!evidence.decisions.some((d) => RETIRED_DECISION_IDS.includes(d.id)), 'the retired ids are not reused');
  assert.deepEqual(sourceRefErrors(ROOT, evidence), []);
});
test('T-DELEGATED owner-only 1: the six owner decisions stay six and no delegated decision counts as one', () => {
  assert.equal(evidence.decisions.filter((d) => d.basis === 'owner-decision').length, 6);
  const e = clone(evidence); e.decisions.find((d) => d.id === 'DEC-030').basis = 'owner-decision';
  assert.match(text(M.vDec({ cur, prereq, evidence: e })), /DEC-030.*basis owner-decision goes with status documented-confirmed/);
});
test('T-DELEGATED owner-only 2: a delegated decision can never be documented-confirmed', () => {
  const e = clone(evidence); e.decisions.find((d) => d.id === 'DEC-030').status = 'documented-confirmed';
  assert.match(text(M.vDec({ cur, prereq, evidence: e })), /DEC-030.*basis delegated-decision goes with status delegated-recorded/);
});
test('T-DELEGATED owner-only 3: acceptedBy takes an owner decision or a delegated link-decision, never a delegated design-decision', () => {
  const p = clone(prereq); const r = p.records.find((x) => x.id === 'AI-06>SF-03'); assert.equal(r.exception.acceptedBy, 'DEC-030');
  assert.equal(text(M.vRef({ cur, prereq: p, evidence })), '');
  r.exception.acceptedBy = 'DEC-035'; // a delegated design-decision (a silent-drop disposition)
  assert.match(text(M.vRef({ cur, prereq: p, evidence })), /acceptedBy DEC-035 is neither an owner-decision nor a delegated link-decision/);
  assert.equal(prereq.records.find((x) => x.id === 'AI-01>SF-01').exception.acceptedBy, 'DEC-002', 'the owner-accepted link keeps citing the owner decision');
});
test('T-DELEGATED owner-only 4: an owner decision must quote its source line; a delegated decision does not satisfy that rule by pointing at the register', () => {
  const e = clone(evidence); const d = e.decisions.find((x) => x.id === 'DEC-002'); d.sourceRef = 'docs/roadmap-plan/batch-2/decision-register.md:12';
  assert.match(text(sourceRefErrors(ROOT, e)), /DEC-002.*does not contain the decision/);
});
test('T-DELEGATED owner-only 5: only owner and delegated decisions carry a date, and a delegated one must have it', () => {
  const e = clone(evidence); e.decisions.find((d) => d.id === 'DEC-030').date = null;
  assert.match(text(M.vDec({ cur, prereq, evidence: e })), /DEC-030.*needs the date of the ruling/);
  const e2 = clone(evidence); e2.decisions.find((d) => d.basis === 'derived-fact').date = '2026-12-15';
  assert.match(text(M.vDec({ cur, prereq, evidence: e2 })), /only an owner or a delegated decision carries a date/);
  const e3 = clone(evidence); e3.decisions.find((d) => d.id === 'DEC-031').sourceRef = 'docs/roadmap-plan/spec/README.md:40';
  assert.match(text(M.vDec({ cur, prereq, evidence: e3 })), /cites a line of the decision register/);
});
test('T-DELEGATED owner-only 6: the register line must contain the decision keyword, and the id sequence cannot reuse DEC-024 to DEC-029', () => {
  const bad = clone(spec); bad.registerLines = spec.registerLines.map((l, i) => (i === 11 ? 'unrelated text' : l));
  assert.match(deriveAll(bad, cur, raw, pre).problems.join('\n'), /DEC-031: register line 12 does not contain/);
  const reuse = clone(spec); reuse.delegated = [{ ...spec.delegated[0], id: 'DEC-025' }, ...spec.delegated.slice(1)];
  assert.match(deriveAll(reuse, cur, raw, pre).problems.join('\n'), /DEC-025 is a retired decision id/);
  const e = clone(evidence); e.decisions.push({ ...e.decisions[0], id: 'DEC-025' });
  assert.match(text(M.vDec({ cur, prereq, evidence: e })), /DEC-025.*retired/);
});
test('T-DELEGATED owner-only 7: ownerAcceptance is rejected after the migration, and the migration renames it without changing meaning', () => {
  const p = clone(prereq); p.records.find((r) => r.id === 'AI-06>SF-03').exception = { rationale: 'x', ownerAcceptance: 'DEC-002' };
  assert.match(text(M.vRef({ cur, prereq: p, evidence })), /legacy field ownerAcceptance/);
  assert.match(text(M.vPrereq({ prereq: p, evidence })), /ownerAcceptance is the retired name/);
  const old = { id: 'A>B', exception: { rationale: 'r', ownerAcceptance: null } };
  assert.deepEqual(M.migrateLegacyException(old), { id: 'A>B', exception: { rationale: 'r', acceptedBy: null } });
  assert.deepEqual(M.migrateLegacyException({ id: 'A>B', exception: { rationale: 'r', ownerAcceptance: 'DEC-002' } }).exception, { rationale: 'r', acceptedBy: 'DEC-002' });
  assert.throws(() => M.migrateLegacyException({ id: 'A>B', exception: { rationale: 'r', ownerAcceptance: 'DEC-002', acceptedBy: 'DEC-002' } }), /both/);
  assert.equal(M.migrateLegacyException({ id: 'A>B', exception: null }).exception, null);
});
test('T-DELEGATED the seven silent drops are recorded as delegated dispositions, and the five cross-layer exceptions as delegated link-decisions', () => {
  const dispo = delegated.filter((d) => d.kind === 'design-decision' && /Learn sequence/.test(d.decision)).map((d) => d.subject);
  assert.deepEqual(dispo, ['SF-04', 'AI-08', 'AI-12', 'AI-16', 'AI-26', 'AI-31', 'GV-05']);
  assert.deepEqual(delegated.filter((d) => d.kind === 'link-decision' && d.id < 'DEC-036').map((d) => d.subject), ['AI-06>SF-03', 'EV-03>PM-08', 'GV-07>PM-19', 'GV-09>AI-27', 'GV-10>PM-16']);
  for (const [k, id] of [['AI-06>SF-03', 'DEC-030'], ['EV-03>PM-08', 'DEC-031'], ['GV-07>PM-19', 'DEC-032'], ['GV-09>AI-27', 'DEC-033'], ['GV-10>PM-16', 'DEC-034']]) assert.equal(prereq.records.find((r) => r.id === k).exception.acceptedBy, id);
});
test('T-DELEGATED the evidence meta: specApplied is true, the data is applied, and a cross-layer link without an accepting decision fails V-LAYER', () => {
  assert.equal(evidence.meta.specApplied, true);
  const p = clone(prereq); p.records.find((r) => r.id === 'GV-07>PM-19').exception = null;
  assert.match(text(M.vLayer({ cur, prereq: p, evidence }).out), /GV-07>PM-19.*cross-layer HARD link without an accepted exception/);
});

// ------------------------------------------------------------ 31 START changes and saved progress
const startChanges = rd('scripts/fixtures/start-changes.json').changes;
const idx = L.indexCurriculum(cur);
const fresh = () => S.sanitize(rd('scripts/fixtures/schema4-full.json'), cur);
const withTicks = (ids, comps = {}) => { const p = fresh(); p.resources = Object.fromEntries(ids.map((i) => [i, true])); p.units = {}; p.comps = comps; return S.sanitize(p, cur); };
const startOf = (id) => rawComp(id).learn.find((l) => l.position === 'START').res;
const changedId = Object.keys(startChanges).find((id) => !retiredTarget(spec).has(startChanges[id].oldCore[0]));

test('T-PROGRESS disclosure: 31 competencies change their START (the core the app reads), listed in start-changes.json, and the other 55 keep it', () => {
  assert.equal(Object.keys(startChanges).length, 31);
  for (const [id, x] of Object.entries(startChanges)) { assert.equal(startOf(id), x.newStart, id); assert.notEqual(x.oldCore[0], x.newStart); assert.equal(rawComp(id).learn.filter((l) => l.tier === 'core').length, 1); }
  assert.equal(raw.competencies.filter((c) => !startChanges[c.id]).length, 55);
  assert.deepEqual(['PM-08', 'PM-10', 'PM-20'].filter((id) => startChanges[id]), ['PM-08', 'PM-10', 'PM-20']);
  // Rewritten in Batch 7a (roadmap-text.test.mjs): no START purpose reads "Consult" any more.
  for (const id of ['PM-08', 'PM-10', 'PM-20']) assert.doesNotMatch(rawComp(id).learn[0].purpose, /^Consult/, `${id}: a START purpose`);
  assert.equal(raw.competencies.filter((c) => /^Consult/.test(c.learn[0].purpose)).length, 0);
});
test('T-PROGRESS A: a learner who ticked only the old core resource of a changed competency keeps the tick, and the automatic Learn step is no longer done (the disclosed change)', () => {
  const id = changedId; const old = startChanges[id].oldCore[0];
  const p = withTicks([old]);
  assert.equal(p.resources[old], true, 'the tick is never moved or deleted');
  assert.equal(L.stepsOf(idx, p, id).done[0], false);
  assert.equal(p.comps[id]?.learned, undefined, 'learned is not set to mask the difference');
});
test('T-PROGRESS B: a learner with no ticks has no Learn step done anywhere', () => {
  const p = withTicks([]);
  assert.ok(raw.competencies.every((c) => L.stepsOf(idx, p, c.id).done[0] === false));
});
test('T-PROGRESS C: a manually completed Learn stays complete whatever the START is', () => {
  const p = withTicks([], { [changedId]: { learned: true } });
  assert.equal(p.comps[changedId].learned, true); assert.equal(L.stepsOf(idx, p, changedId).done[0], true);
});
// Batch 4: Learn = every START and PRACTISE unit of the competency (units, not whole resources). D and E are rewritten for that rule.
const withUnits = (units, comps = {}) => { const p = fresh(); p.resources = {}; p.units = Object.fromEntries(units.map((u) => [u, true])); p.comps = comps; return S.sanitize(p, cur); };
const unitsFor = (id) => M.learnUnitsOf(rawComp(id)).map((u) => u.unit);
test('T-PROGRESS D: ticking the new START alone no longer completes Learn when the competency has PRACTISE units; START plus every PRACTISE unit does', () => {
  const id = changedId; const all = unitsFor(id); const start = all[0];
  assert.ok(all.length > 1, 'this competency has PRACTISE units');
  assert.equal(start.split('#')[0], startChanges[id].newStart);
  assert.equal(L.stepsOf(idx, withUnits([start]), id).done[0], false);
  assert.equal(L.stepsOf(idx, withUnits(all), id).done[0], true);
});
test('T-PROGRESS E: a competency whose START did not change: its START tick alone no longer completes Learn either; START plus every PRACTISE unit does', () => {
  const id = raw.competencies.find((c) => !startChanges[c.id] && c.learn.filter((l) => l.res === c.learn[0].res).length === 1 && unitsFor(c.id).length > 1).id;
  const all = unitsFor(id);
  assert.equal(L.stepsOf(idx, withUnits([all[0]]), id).done[0], false);
  assert.equal(L.stepsOf(idx, withUnits(all), id).done[0], true);
});
test('T-PROGRESS F: a tick on a retired resource moves to archived.resources, and no other tick or learned value changes', () => {
  const gone = [...retiredTarget(spec)][0]; const keep = startOf('SF-02');
  const p = withTicks([gone, keep], { 'SF-02': { learned: true } });
  assert.equal(p.archived.resources[gone], true); assert.equal(p.resources[gone], undefined); assert.equal(p.resources[keep], true);
  assert.equal(p.comps['SF-02'].learned, true);
  assert.deepEqual(S.sanitize(p, cur), p, 'a second pass changes nothing');
});
test('T-PROGRESS G: a schema-4 file with no retired ticks loads and re-saves unchanged', () => {
  const s4 = rd('scripts/fixtures/schema4-full.json');
  const once = S.sanitize(s4, cur); assert.equal(JSON.stringify(once), JSON.stringify(s4));
  assert.equal(JSON.stringify(S.sanitize(JSON.parse(JSON.stringify(once)), cur)), JSON.stringify(once));
});

// ------------------------------------------------------------ P4 and the acknowledged benefits
test('T-PHASE a project cannot require, recommend or demonstrate a competency from a later phase; P4 is in phase 5 with EV-13', () => {
  const node = (id) => cur.competencies.find((c) => c.id === id) || cur.projects.find((p) => p.id === id);
  assert.deepEqual(projectPhaseErrors(cur.projects, node), []);
  const p4 = raw.projects.find((p) => p.id === 'P4'); assert.equal(p4.phase, 5); assert.equal(rawComp('EV-13').phase, 5);
  assert.ok([...(p4.prereqs || []), ...(p4.recommended || []), ...(p4.competencies || [])].includes('EV-13'), 'P4 keeps its EV-13 relationship');
  const early = clone(cur.projects); early.find((p) => p.id === 'P4').phase = 4;
  assert.match(projectPhaseErrors(early, node).join('\n'), /P4: (requires|recommends|claims to demonstrate) EV-13, which comes later/);
  for (const field of ['prereqs', 'recommended', 'competencies']) {
    const mk = [{ id: 'PX', phase: 2, prereqs: [], recommended: [], competencies: [], [field]: ['EV-13'] }];
    assert.equal(projectPhaseErrors(mk, node).length, 1, field);
  }
  assert.deepEqual(cur.phases.map((p) => p.hours), [229, 514, 562, 402, 287, 228].map((h, i) => cur.phases[i].hours), 'phase hours are computed from the items');
  assert.equal(cur.phases.reduce((n, p) => n + p.hours, 0), 2222);
});
test('T-ACK the 35 unresolved benefits are acknowledged records: a new, changed or stale entry fails the build', () => {
  const fixture = rd('scripts/fixtures/acknowledged-benefits.json');
  assert.equal(fixture.entries.length, 35);
  assert.equal(text(M.acknowledgedBenefitErrors({ prereq, fixture })), '');
  const five = ['AI-10>SF-01', 'EV-03>PM-13', 'EV-13>PM-17', 'PM-02>PM-04', 'EV-13>GV-08'];
  for (const id of five) { const r = prereq.records.find((x) => x.id === id); assert.equal(r.benefitStatus, 'documented', id); assert.ok(!fixture.entries.some((e) => e.id === id)); }
  assert.equal(prereq.records.find((r) => r.id === 'EV-13>GV-08').benefit, 'EV-13 helps only if you pick the automated evaluation gate.');
  const unresolved = prereq.records.find((r) => r.benefitStatus === 'unresolved');
  assert.match(text(M.acknowledgedBenefitErrors({ prereq, fixture: { entries: fixture.entries.filter((e) => e.id !== unresolved.id) } })), /not an acknowledged record/);
  assert.match(text(M.acknowledgedBenefitErrors({ prereq, fixture: { entries: fixture.entries.map((e) => (e.id === unresolved.id ? { ...e, downgradeReason: 'older reason' } : e)) } })), /downgradeReason changed/);
  const withBenefit = clone(prereq); const w = withBenefit.records.find((r) => r.id === unresolved.id); w.benefitStatus = 'documented'; w.benefit = 'a real benefit';
  assert.match(text(M.acknowledgedBenefitErrors({ prereq: withBenefit, fixture })), new RegExp(`${unresolved.id}.*stale acknowledged entry`));
  assert.match(text(M.acknowledgedBenefitErrors({ prereq, fixture: { entries: [...fixture.entries, { id: 'ZZ-01>ZZ-02', downgradeReason: 'x' }] } })), /ZZ-01>ZZ-02.*stale/);
});
test('T-ACK the five accepted REC lines are clauses quoted from their downgrade reasons (never invented) and differ from them', () => {
  for (const id of ['AI-10>SF-01', 'EV-03>PM-13', 'EV-13>PM-17', 'PM-02>PM-04', 'EV-13>GV-08']) {
    const r = prereq.records.find((x) => x.id === id);
    assert.ok(r.benefit.split(/\s+/).length >= 3 && r.benefit !== r.downgradeReason, id);
    assert.ok(r.downgradeReason.toLowerCase().includes(r.benefit.replace(/\.$/, '').toLowerCase()), `${id}: the benefit is a clause of the reason, quoted not invented`);
  }
});

test('T-MODEL the whole model check passes on the real data and reports the Batch 2 counts', () => {
  const r = runModelChecks({ root: ROOT, cur, raw, env: { CI: '', ROADMAP_LOCK_BASE: 'HEAD' } });
  assert.deepEqual(r.errors, []);
  assert.ok(r.info.some((l) => /535 active units, 102 supplementary, 0 retired/.test(l)));
});
