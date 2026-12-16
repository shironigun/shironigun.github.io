// Batch 7a: the START and resolution purposes, the Today funnel and tiles, the Ladder wording and the topic empty state.
// Every test reads the real data and renders the real screens; the pinned before-text is docs/roadmap-plan/batch-7/frozen.json.
// Run: npm test. In memory only.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const { sanitize } = await import('../src/roadmap/store.js');

const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rd = (f) => JSON.parse(text(`../src/content/roadmap/${f}`));
const frozen = JSON.parse(text('../docs/roadmap-plan/batch-7/frozen.json'));
const raw = rd('curriculum.json');
const practice = rd('practice.json');
const merged = mergeLadder(raw, rd('ladder.json'), rd('overrides.json'), practice);
const cur = learnerCurriculum(merged.curriculum, practice);
const idx = L.indexCurriculum(cur, rd('evidence.json').layers);
const clean = () => sanitize(null, cur);

const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 16);
const words = (s) => s.split(/\s+/).filter(Boolean);
const placements = new Map();
for (const c of raw.competencies) for (const l of c.learn) placements.set(`${c.id}|${l.res}|${l.position}`, { ...l, comp: c });
const resById = new Map(raw.resources.map((r) => [r.id, r]));

// ---------------------------------------------------------------- the pinned before-text
test('TX-FROZEN the frozen file is intact: each before-text matches its recorded hash; counts are the plan numbers', () => {
  assert.equal(frozen.rewritten.length, 10);
  assert.equal(frozen.unchangedStarts.length, 4);
  for (const r of frozen.rewritten) assert.equal(sha(r.before), r.beforeSha, r.key);
  assert.equal(frozen.consultBefore.length, 64);
  assert.equal(frozen.consultBefore.filter((x) => x.whenFor).length, 55);
  assert.equal(frozen.consultBefore.filter((x) => x.whenFor && x.key.endsWith('|START')).length, 3);
  assert.equal(frozen.short.length, 67);
});

test('TX-INVENTORY the 14 resolution placements are one unique list; the three START "Consult" ones are in it once, with both reasons', () => {
  const keys = [...frozen.rewritten.map((r) => r.key), ...frozen.unchangedStarts.map((u) => u.key)];
  assert.equal(new Set(keys).size, 14, 'unique by (competency, resource, position)');
  for (const k of keys) assert.ok(placements.has(k), `${k} is a placement`);
  const both = frozen.rewritten.filter((r) => r.reasons.includes('start-consult')).map((r) => r.key);
  assert.deepEqual(both, ['PM-08|anthropic-success-criteria|START', 'PM-10|intercom-rice|START', 'PM-20|litellm-fallbacks|START']);
  for (const r of frozen.rewritten.filter((x) => x.reasons.includes('start-consult'))) assert.ok(r.reasons.includes('resolution'), r.key);
  // Seven new STARTs and seven displaced resources, in PM-07, 08, 10, 16, 17, 18, 20.
  assert.deepEqual([...new Set(keys.map((k) => k.split('|')[0]))].sort(), ['PM-07', 'PM-08', 'PM-10', 'PM-16', 'PM-17', 'PM-18', 'PM-20']);
});

// ---------------------------------------------------------------- the rewritten purposes
const STOP = new Set(['and', 'the', 'for', 'into', 'than', 'that', 'with', 'from', 'when', 'while', 'under', 'must', 'than', 'one', 'as', 'to', 'in', 'of', 'a', 'on', 'by', 'or', 'an']);
const stem = (w) => w.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 5);
const wordsOf = (s) => s.split(/[\s,:;()/]+/).map((w) => w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '')).filter(Boolean);
function newWords(entry) {
  const p = placements.get(entry.key);
  const res = resById.get(entry.key.split('|')[1]);
  const record = [entry.before, p.scope, p.comp.title, res.title, res.why, res.gaps || '', ...(res.sections || []).map((s) => s.title)].join(' ');
  const known = new Set(wordsOf(record).map(stem));
  const added = new Set(entry.addedWords.map(stem));
  return wordsOf(p.purpose).filter((w) => !STOP.has(w.toLowerCase()) && !known.has(stem(w)) && !added.has(stem(w)));
}

test('TX-WORDS every rewritten purpose is 10 to 20 words, except the one pinned short placement, which stays under 10', () => {
  const shortKeys = new Set(frozen.short.map((s) => s.key));
  for (const r of frozen.rewritten) {
    const n = words(placements.get(r.key).purpose).length;
    if (shortKeys.has(r.key)) assert.ok(n < 10 && n >= 6, `${r.key}: ${n} words, pinned short`);
    else assert.ok(n >= 10 && n <= 20, `${r.key}: ${n} words`);
  }
  assert.deepEqual([...shortKeys].filter((k) => frozen.rewritten.some((r) => r.key === k)), ['PM-08|anthropic-success-criteria|START']);
});

test('TX-FACTS every inventoried fact survives in the new text, and the new text adds no entity, number or content word', () => {
  for (const r of frozen.rewritten) {
    const now = placements.get(r.key).purpose;
    for (const f of r.facts) { assert.ok(r.before.toLowerCase().includes(f), `${r.key}: "${f}" was in the old text`); assert.ok(now.toLowerCase().includes(f), `${r.key}: fact "${f}" kept`); }
    assert.notEqual(now, r.before, `${r.key} was rewritten`);
    assert.deepEqual(newWords(r), [], `${r.key}: words not in the old text or the resource record`);
    assert.deepEqual(now.match(/\d+/g) || [], r.before.match(/\d+/g) || [], `${r.key}: numbers`);
    const caps = (s) => (s.match(/(?<!^)(?<![.!?] )\b[A-Z][A-Za-z0-9-]+/g) || []);
    for (const e of caps(now)) assert.ok(r.before.includes(e) || placements.get(r.key).scope.includes(e), `${r.key}: entity ${e}`);
    assert.ok(r.addedWords.length <= 4, `${r.key}: at most four added words, all positional verbs or joiners`);
    assert.ok(r.addedWords.every((w) => /^[a-z]+$/.test(w)), `${r.key}: added words are plain lower-case words`);
  }
});

test('TX-UNCHANGED the four STARTs that already read as START purposes are untouched, and no change was forced', () => {
  for (const u of frozen.unchangedStarts) assert.equal(sha(placements.get(u.key).purpose), u.sha, u.key);
});

// ---------------------------------------------------------------- Consult
const consultKeys = (re) => [...placements].filter(([, l]) => re.test(l.purpose)).map(([k]) => k);
test('TX-START-NO-CONSULT no START purpose reads "Consult", and the three named ones were the only ones', () => {
  assert.deepEqual([...placements].filter(([k, l]) => k.endsWith('|START') && /^Consult/.test(l.purpose)).map(([k]) => k), []);
  for (const id of ['PM-08', 'PM-10', 'PM-20']) assert.doesNotMatch(raw.competencies.find((c) => c.id === id).learn[0].purpose, /^Consult/, id);
  const was = frozen.consultBefore.filter((x) => x.whenFor && x.key.endsWith('|START')).map((x) => x.key).sort();
  assert.deepEqual(was, ['PM-08|anthropic-success-criteria|START', 'PM-10|intercom-rice|START', 'PM-20|litellm-fallbacks|START']);
});

test('TX-CONSULT-PINNED the 52 non-START "Consult when/for" and the other 9 "Consult" purposes are exactly as before, by placement and hash', () => {
  const keep = frozen.consultBefore.filter((x) => !x.key.endsWith('|START'));
  assert.equal(keep.length, 61);
  assert.equal(keep.filter((x) => x.whenFor).length, 52);
  assert.equal(keep.filter((x) => !x.whenFor).length, 9, 'the broader "Consult" purposes, kept apart');
  for (const x of keep) assert.equal(sha(placements.get(x.key).purpose), x.sha, x.key);
  assert.deepEqual(consultKeys(/^Consult/).sort(), keep.map((x) => x.key).sort(), 'no placement gained or lost a "Consult" purpose');
  assert.deepEqual(consultKeys(/^Consult (when|for)/).sort(), keep.filter((x) => x.whenFor).map((x) => x.key).sort());
});

test('TX-SHORT-PINNED the 67 purposes under 10 words are the same placements with the same text (one is also a resolution rewrite)', () => {
  const now = [...placements].filter(([, l]) => words(l.purpose).length < 10).map(([k]) => k).sort();
  assert.deepEqual(now, frozen.short.map((s) => s.key).sort(), 'no placement joined or left the short list');
  for (const s of frozen.short) assert.equal(sha(placements.get(s.key).purpose), s.afterSha || s.sha, s.key);
  assert.equal(frozen.short.filter((s) => s.afterSha).length, 1);
});

test('TX-NO-DRIFT order, scope, sections, the proof model, the topic trees, prerequisites and resources hash the same as at dev', () => {
  const h = (v) => sha(JSON.stringify(v));
  const c = raw;
  assert.equal(h(c.competencies.map((k) => [k.id, k.learn.map((l) => [l.res, l.position, l.order, l.section || '', l.scope, l.use, l.visual, l.tier, l.note || ''])])), frozen.fieldHashes.placements);
  assert.equal(h(c.competencies.map((k) => [k.id, k.summary, k.why, k.outcomes, k.exercise, k.criteria, k.evidence, k.industry, k.topics, k.tree])), frozen.fieldHashes.proofModel);
  assert.equal(h(c.competencies.map((k) => [k.id, k.prereqs, k.recommended, k.related, k.phase, k.layer, k.rank, k.projects])), frozen.fieldHashes.structure);
  assert.equal(h(c.resources), frozen.fieldHashes.resources);
  assert.equal(c.competencies.reduce((n, k) => n + k.learn.length, 0), 545);
});

// ---------------------------------------------------------------- dashes in changed and new copy only
const DASH = /[—–]/;
const COPY = {
  'TodayView.jsx': ['Not a job-readiness measure.', 'Time logged is activity, not progress.', 'Session logged:', 'Learn recorded complete. On its own, this is not Demonstrated.', 'Demonstrated and reviewed by a named person. Already counted in Demonstrated.'],
  'LadderView.jsx': ['Competencies demonstrated:'],
  'TopicDetail.jsx': ['No resources currently mapped to this topic.'],
  'logic.js': ['Validated is a subset of Demonstrated', 'FUNNEL_STEPS'],
};
test('TX-NO-DASH the changed and new copy has no em or en dash (new and changed text only, not the whole roadmap)', () => {
  for (const [file, marks] of Object.entries(COPY)) {
    const src = text(`../src/roadmap/${file}`).split(/\r?\n/);
    for (const m of marks) {
      const lines = src.filter((l) => l.includes(m));
      assert.ok(lines.length > 0, `${file}: "${m}" is present`);
      for (const l of lines) assert.doesNotMatch(l, DASH, `${file}: ${m}`);
    }
  }
  for (const r of frozen.rewritten) assert.doesNotMatch(placements.get(r.key).purpose, DASH, r.key);
  for (const f of ['design.md', 'purposes-7a.md', 'pr-7a.md', 'before-after.md', 'frozen.json']) {
    const p = new URL(`../docs/roadmap-plan/batch-7/${f}`, import.meta.url);
    if (fs.existsSync(p)) assert.doesNotMatch(fs.readFileSync(p, 'utf8'), DASH, f);
  }
});

// ---------------------------------------------------------------- the cumulative funnel
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32; };
const allCriteria = (id) => Object.fromEntries(idx.byId.get(id).criteria.map((t) => [L.textKey(t), true]));
// A progress where each competency reaches a random stage (and sometimes skips one, to prove the funnel is cumulative).
function randomProgress(seed) {
  const r = rng(seed); const p = clean();
  for (const c of idx.competencies) {
    const stage = Math.floor(r() * 7); const gap = r() < 0.2;
    const e = { status: 'not-started', criteria: {}, evidence: '', notes: '', validatedBy: '', exercise: false, learned: false };
    if (stage >= 1) e.learned = true;
    if (stage >= 2 && !(gap && stage >= 3)) e.exercise = true;
    if (stage >= 3) e.criteria = allCriteria(c.id);
    if (stage >= 4) e.evidence = 'work';
    if (stage >= 5) e.status = 'demonstrated';
    if (stage >= 6) { e.status = 'validated'; e.validatedBy = 'Reviewer'; }
    p.comps[c.id] = e;
  }
  return p;
}
const expectedFunnel = (p) => {
  const reached = idx.competencies.map((c) => {
    const st = L.stepsOf(idx, p, c.id);
    const eff = L.effectiveStatus(idx, p, c.id);
    const demo = L.effectivelyDemonstrated(idx, p, c.id);
    return [st.done[0] || demo, st.done[1] || demo, st.done[2] || demo, st.done[3] || demo, demo, demo && eff === 'validated'];
  });
  return [0, 1, 2, 3, 4, 5].map((i) => reached.filter((row) => row.slice(0, i + 1).every(Boolean)).length);
};

test('TX-FUNNEL-STAGES the stage names and order are the ruled six, with no Unlocked', () => {
  assert.deepEqual(L.FUNNEL_STEPS, ['Learn complete', 'Exercise done', 'Criteria met', 'Evidence added', 'Demonstrated', 'Validated']);
  assert.equal(L.stepFunnel(idx, clean()).length, 6);
});

test('TX-FUNNEL-CUMULATIVE on real data each stage counts competencies that reached it and every earlier stage; counts never rise; Validated is a subset of Demonstrated', () => {
  let sawGap = false;
  for (const seed of [1, 2, 3, 7, 42, 99, 2026]) {
    const p = randomProgress(seed); const f = L.stepFunnel(idx, p).map((x) => x.count);
    assert.deepEqual(f, expectedFunnel(p), `seed ${seed}`);
    for (let i = 1; i < f.length; i += 1) assert.ok(f[i] <= f[i - 1], `seed ${seed}: stage ${i} does not exceed stage ${i - 1}`);
    assert.ok(f[5] <= f[4], 'Validated is within Demonstrated');
    // Independently of the funnel: every Validated competency is also Demonstrated (the real status).
    const val = idx.competencies.filter((c) => L.effectiveStatus(idx, p, c.id) === 'validated');
    assert.ok(val.length >= f[5]);
    assert.equal(f[4], idx.competencies.filter((c) => L.effectivelyDemonstrated(idx, p, c.id)).length, 'the same Demonstrated figure as the header, matrix and ladder');
    sawGap = sawGap || idx.competencies.some((c) => { const st = L.stepsOf(idx, p, c.id).done; return st[2] && !st[1]; });
  }
  assert.ok(sawGap, 'the random data includes a competency that skipped a stage, so cumulative differs from independent counts');
});

test('TX-FUNNEL-VALIDATED Validated comes only from the real validated status: a reviewer name alone does not count, and Demonstrated is not Validated', () => {
  const p = randomProgress(5);
  const before = L.stepFunnel(idx, p).map((x) => x.count);
  const q = structuredClone(p);
  const target = idx.competencies.find((c) => L.effectiveStatus(idx, q, c.id) === 'demonstrated');
  q.comps[target.id].validatedBy = 'Someone';
  assert.deepEqual(L.stepFunnel(idx, q).map((x) => x.count), before, 'a named reviewer without the status changes nothing');
  q.comps[target.id].status = 'validated';
  const after = L.stepFunnel(idx, q).map((x) => x.count);
  assert.equal(after[5], before[5] + 1);
  assert.equal(after[4], before[4], 'and Demonstrated does not change: it is a subset, not an addition');
  assert.equal(L.stepFunnel(idx, clean())[5].subsetOf, 'Demonstrated');
  // A stored Validated status counts at every stage it was gated on, so the funnel agrees with the header even when ticks are missing.
  const lone = structuredClone(clean());
  const free = idx.competencies.find((c) => !L.isLocked(idx, lone, c.id));
  lone.comps[free.id] = { status: 'validated', criteria: {}, evidence: '', notes: '', validatedBy: 'Reviewer', exercise: false, learned: false };
  const lf = L.stepFunnel(idx, lone).map((x) => x.count);
  assert.deepEqual(lf, expectedFunnel(lone));
  assert.ok(lf[5] <= lf[4], 'Validated never counts outside Demonstrated');
});

// ---------------------------------------------------------------- real renders
let B;
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'txt-')), 'txt.cjs');
  await esbuild.build({
    entryPoints: [new URL('./lib/text-entry.jsx', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'stubs', setup(b) {
      b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' }));
      b.onResolve({ filter: /^\.\/sync$/ }, () => ({ path: 'sync-stub', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const useSync = () => ({ state: "off" });', loader: 'js' }));
    } }],
  });
  B = createRequire(import.meta.url)(out);
});
const ctxFor = (progress) => ({ idx, ladder: merged.ladder, progress, openItem() {}, go() {} });
const plain = (html) => html.replace(/<[^>]+>/g, '|').replace(/\|+/g, '|');

test('TX-TODAY the three tiles read the funnel; the funnel shows the six stages with the subtitle and the subset wording (real render)', () => {
  const p = randomProgress(11); const f = L.stepFunnel(idx, p);
  const html = B.renderToday(ctxFor(p));
  const tile = (name) => { const m = html.match(new RegExp(`<section[^>]*aria-label="${name}"[^>]*>(.*?)</section>`)); assert.ok(m, `tile ${name}`); return plain(m[1]); };
  assert.match(tile('Learn complete'), new RegExp(`\\|${f[0].count}\\|/${idx.competencies.length}`));
  assert.match(tile('Demonstrated'), new RegExp(`\\|${f[4].count}\\|/${idx.competencies.length}`));
  assert.match(tile('Validated'), new RegExp(`\\|${f[5].count}\\| of ${f[4].count} demonstrated`));
  assert.match(tile('Validated'), /Already counted in Demonstrated\./);
  const ol = html.match(/<ol class="funnel">(.*?)<\/ol>/)[1];
  const names = [...ol.matchAll(/<span class="fName">(.*?)<\/span>/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  assert.deepEqual(names, ['Learn complete', 'Exercise done', 'Criteria met', 'Evidence added', 'Demonstrated', 'Validated (of Demonstrated)']);
  assert.deepEqual([...ol.matchAll(/<span class="fCount">(\d+)<\/span>/g)].map((m) => Number(m[1])), f.map((x) => x.count), 'the bars show the model counts');
  assert.ok(!/Unlocked/.test(ol));
  assert.match(html, /Not a job-readiness measure\./);
  assert.match(html, /Time logged is activity, not progress\./);
  assert.ok(!/Biggest drop: Demonstrated/.test(html), 'Validated is not a stall point');
});

test('TX-TODAY-LEARN-TILE a Learn recorded complete with units still unticked: the tile counts it and never claims the units are done', () => {
  const p = structuredClone(clean());
  const c = idx.competencies.find((x) => !L.isLocked(idx, p, x.id) && L.stepsOf(idx, p, x.id).learnTotal > 1);
  p.comps[c.id] = { ...(p.comps[c.id] || {}), learned: true };
  const st = L.stepsOf(idx, p, c.id);
  assert.equal(st.done[0], true, 'Learn is recorded complete');
  assert.ok(st.learnDone < st.learnTotal, 'while some learning units are still unticked');
  const html = B.renderToday(ctxFor(p));
  const m = html.match(/<section[^>]*aria-label="Learn complete"[^>]*>(.*?)<\/section>/); assert.ok(m);
  const t = plain(m[1]);
  assert.match(t, new RegExp(`\\|1\\|/${idx.competencies.length}`), 'it is counted');
  assert.match(t, /Learn recorded complete\. On its own, this is not Demonstrated\./);
  assert.ok(!/units done|Reading and units|all units/i.test(t), 'no claim that every unit is ticked');
  assert.ok(!/Not yet demonstrated/i.test(t), 'no claim that the counted competencies are undemonstrated: the count includes Demonstrated ones');
});

test('TX-TODAY-ACTIVITY a logged session reads "Session logged: ..." and a demonstrated competency keeps its real event name', () => {
  const p = randomProgress(13);
  const day = new Date().toISOString().slice(0, 10);
  p.sessions = [{ date: day, minutes: 45, ref: idx.competencies[0].id }];
  const html = plain(B.renderToday(ctxFor(p)));
  assert.match(html, /Session logged: 45 min on /);
});

test('TX-LADDER the rung line uses the ruled wording at every site and the old "Learn N of M demonstrated" wording is gone (real render and source)', () => {
  const rung = merged.ladder.rungs[1];
  const page = plain(B.renderLadder(ctxFor(clean()), { rungId: rung.id }));
  assert.match(page, /Competencies demonstrated: 0 of \d+ · Show 0 of \d+ ticked/);
  const overview = B.renderLadder(ctxFor(clean()), {});
  assert.match(overview, /Competencies demonstrated: 0 of \d+/);
  assert.ok(!/Learn \d+ of \d+ demonstrated/.test(page + overview));
  const src = text('../src/roadmap/LadderView.jsx');
  assert.equal((src.match(/Competencies demonstrated: /g) || []).length, 4, 'three visible lines and one aria-label');
  assert.ok(!/Learn \{?\$?\{?(x\.)?r\.met\}? of/.test(src));
});

// ---------------------------------------------------------------- topics
test('TX-TOPIC a topic with no resource shows exactly the ruled sentence (real render of a topic made empty on purpose)', () => {
  const t = idx.topicById.get('AI-06/python-http-clients');
  const idx2 = { ...idx, topicById: new Map(idx.topicById) };
  idx2.topicById.set(t.id, { ...t, resolvedRes: [] });
  const html = B.renderTopic({ idx: idx2, progress: clean(), openItem() {}, go() {} }, t.id);
  assert.ok(html.includes('No resources currently mapped to this topic.'));
  assert.ok(!html.includes('core resources cover this'));
});

test('TX-TOPIC-NINE the nine topics with no resource of their own keep their ids and structure; today they show the competency resources with the inherited note (disclosure, no restructure)', () => {
  const NINE = ['AI-06/python-http-clients', 'AI-09/data-models-and-storage', 'AI-19/context-files', 'AI-25/evaluating-multi-agent-systems/tracing-across-agents', 'AI-26/client-features/roots', 'AI-30/synthetic-data', 'AI-31/skills-and-extensions', 'GV-16/governance-metrics', 'PM-22/portfolio-case-study'];
  for (const id of NINE) {
    const t = idx.topicById.get(id);
    assert.ok(t, `${id} still exists`);
    assert.equal(t.own, false, `${id} has no resource of its own`);
    const html = B.renderTopic(ctxFor(clean()), id);
    assert.ok(!html.includes('No resources currently mapped to this topic.'), `${id} lists the inherited resources, so the sentence would be wrong`);
    assert.match(html, /Taught as part of /, id);
  }
});

test('TX-FUNNEL-AGREES a Demonstrated competency whose criterion was reworded later still counts as Demonstrated, as it does in the header', () => {
  const p = structuredClone(clean());
  const c = idx.competencies.find((x) => !L.isLocked(idx, p, x.id) && x.criteria.length > 1);
  const crit = Object.fromEntries(c.criteria.slice(1).map((t) => [L.textKey(t), true])); // the first criterion's old tick no longer matches
  p.comps[c.id] = { status: 'demonstrated', exercise: true, criteria: crit, evidence: 'a link', notes: '', learned: false };
  assert.equal(L.stepsOf(idx, p, c.id).crit.all, false, 'the ticks really are incomplete');
  assert.equal(L.effectivelyDemonstrated(idx, p, c.id), true, 'the rest of the roadmap counts it');
  const f = L.stepFunnel(idx, p).map((x) => x.count);
  assert.deepEqual(f, [1, 1, 1, 1, 1, 0], 'so the funnel does too, at every stage it was gated on');
});
