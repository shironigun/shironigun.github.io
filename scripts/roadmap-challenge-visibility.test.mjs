// Plan A, Task 11: the reference stays out of everything the app shows or stores before an attempt was submitted
// (CH-V1 to CH-V4; CH-V5 is a browser check). These checks guard against accidental exposure through the app. They are not
// access control: the reference files are public in the site's source. No reference file exists under src/ yet (Task 12
// writes them), so the tests use fixture references written to a temporary folder and passed in.
// Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, removeEventListener() {} };
globalThis.document = { createElement: () => ({ click() {} }), addEventListener() {}, visibilityState: 'visible' };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');
const { searchResults, challengeSearchText } = await import('../src/roadmap/searchIndex.js');
const { scanDist, MARKER, LAZY_REFERENCE_CHUNK } = await import('./check-reference-chunks.mjs');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const practice = read('practice.json');
const merged = mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), practice);
const full = merged.curriculum;
const live = learnerCurriculum(full, { ...practice, live: true });
const idx = L.indexCurriculum(live);
const empty = () => S.sanitize(null, live);
const T0 = Date.parse('2026-12-10T10:00:00.000Z');
const ch = (id) => idx.chById.get(id);
const QUESTIONS = Array.from({ length: 10 }, (_, i) => `Question ${i + 1}: why?`);

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ch-visibility-'));
process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
const write = (dir, rel, text) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };

// A fixture reference, as Task 12 will write them (see ChallengeReference.jsx for the contract), in a temp folder.
const fixtureDir = path.join(tmp, 'challenges');
const FINDINGS = ['FIXTURE-FINDING-zq7 the second claim was approved although the policy excludes water damage', 'FIXTURE-FINDING-kx4 two of the ten outputs share one wrong date format'];
write(fixtureDir, 'ch1.reference.json', JSON.stringify({ id: 'CH1', marker: 'REF-MARKER-CH1', findings: FINDINGS, rubric: [{ key: 'findings', guidance: 'FIXTURE-GUIDANCE-p2m full marks name both' }] }));
// Every reference finding there is: the fixtures and, from Task 12 on, the real files under src/.
const realDir = fileURLToPath(new URL('../src/content/roadmap/challenges/', import.meta.url));
const realFiles = fs.existsSync(realDir) ? fs.readdirSync(realDir).filter((f) => f.endsWith('.reference.json')).map((f) => path.join(realDir, f)) : [];
const fixtureFiles = fs.readdirSync(fixtureDir).map((f) => path.join(fixtureDir, f));
const allFindings = [...fixtureFiles, ...realFiles].flatMap((f) => JSON.parse(fs.readFileSync(f, 'utf8')).findings);
const helpers = { pillarName: (i, id) => id, costLabel: () => 'Free' };

test('CH-V1 canRevealReference is false with only drafts, and true only for the challenge that has a submission', () => {
  const p = empty();
  const c1 = ch('CH1');
  const { attemptId } = L.startAttempt(p, c1, T0);
  L.setAnswer(p, c1, attemptId, 'a long draft', T0 + 1000);
  assert.equal(L.canRevealReference(p, 'CH1'), false, 'a text draft');
  const c6 = ch('CH6');
  const q = L.startAttempt(p, c6, T0, { questions: { questions: QUESTIONS } }).attemptId;
  L.answerNext(p, c6, q, 'one answer', T0 + 1000);
  assert.equal(L.canRevealReference(p, 'CH6'), false, 'a qa10 draft with answers');
  // ten drafts cannot exist, but a draft next to a submitted attempt of ANOTHER challenge opens nothing here
  L.submitAttempt(p, c1, attemptId, T0 + 2000);
  assert.equal(L.canRevealReference(p, 'CH1'), true);
  assert.equal(L.canRevealReference(p, 'CH6'), false, 'a submission at CH1 does not open CH6');
  assert.equal(L.canRevealReference(p, 'CH2'), false);
});

test('CH-V2 the search index holds no finding from any reference file, for any query', () => {
  assert.ok(allFindings.length >= 2);
  const everything = (progress) => {
    const queries = ['', 'a', 'e', 'o', 'the', 'claim', 'date', 'water', 'policy', 'format', 'ch', 'CH1', ...allFindings, ...allFindings.flatMap((f) => f.split(/\s+/))];
    return queries.map((q) => JSON.stringify(searchResults({ idx, progress, q, ...helpers, limit: 100000 })));
  };
  const text = everything(empty()).join('\n');
  for (const f of allFindings) assert.equal(text.includes(f), false, `a finding is in the index: ${f.slice(0, 30)}`);
  // challenges are found by their id, title, domain and type, and by nothing the reference holds
  const hits = searchResults({ idx, progress: empty(), q: 'insurance', ...helpers }).filter((h) => h.kind === 'h');
  assert.deepEqual(hits.map((h) => [h.kind, h.id, h.group]), [['h', 'CH1', 'Practice challenges']]);
  assert.deepEqual(searchResults({ idx, progress: empty(), q: 'zq7', ...helpers }), []);
  assert.deepEqual(searchResults({ idx, progress: empty(), q: 'water damage', ...helpers }), []);
  // the text searched for a challenge is its id, title, domain and type
  const c = ch('CH1');
  assert.equal(challengeSearchText(c), `${c.id} ${c.title} ${c.domain} ${c.type}`);
  for (const secret of [c.brief, c.objective, c.reference, c.materials]) assert.equal(challengeSearchText(c).includes(secret), false);
  // the check itself can fail: an index that did take a reference would be caught
  const leaky = JSON.stringify([{ title: 'x', sub: FINDINGS[0] }]);
  assert.equal(FINDINGS.some((f) => leaky.includes(f)), true);
  // and nothing in the index file reaches a reference or its files
  const src = fs.readFileSync(new URL('../src/roadmap/searchIndex.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /import\b[^\n]*(reference|\.json|ChallengeReference)/i);
  assert.doesNotMatch(src, /\.(brief|rubric|reference|materials|findings)\b/);
});

test('CH-V2b practice challenges appear in search only while practice is live', () => {
  const off = L.indexCurriculum(learnerCurriculum(full, { ...practice, live: false }));
  assert.deepEqual(searchResults({ idx: off, progress: empty(), q: 'claim', ...helpers }).filter((r) => r.kind === 'h'), []);
  assert.deepEqual(searchResults({ idx: off, progress: empty(), q: 'CH1', ...helpers }).filter((r) => r.kind === 'h'), []);
  const on = searchResults({ idx, progress: empty(), q: 'ch', ...helpers, limit: 100000 }).filter((r) => r.kind === 'h');
  assert.ok(on.length >= 6);
  assert.equal(on[0].group, 'Practice challenges');
  assert.match(on.find((r) => r.id === 'CH6').sub, /Defence · 60 min/);
});

test('CH-V3 an exported backup holds no finding from any reference file', async () => {
  S.initStore(live);
  S.update((p) => {
    const c1 = ch('CH1');
    const a = L.startAttempt(p, c1, T0).attemptId;
    L.setAnswer(p, c1, a, 'my own analysis of the ten outputs', T0 + 1000);
    L.submitAttempt(p, c1, a, T0 + 2000);
    L.setScores(p, c1, a, { scores: { findings: 25 } }, T0 + 3000);
    const c6 = ch('CH6');
    const b = L.startAttempt(p, c6, T0, { questions: { questions: QUESTIONS } }).attemptId;
    L.answerNext(p, c6, b, 'an answer', T0 + 1000);
    L.submitAttempt(p, c6, b, T0 + 2000);
    L.setScores(p, c6, b, { review: [{ index: 0, note: 'my note' }] }, T0 + 3000);
  });
  assert.equal(L.canRevealReference(S.getProgress(), 'CH1'), true, 'the reference is open here, and still never stored');
  let blob = null;
  const create = URL.createObjectURL;
  URL.createObjectURL = (b) => { blob = b; return 'blob:test'; };
  try { S.exportProgress(); } finally { URL.createObjectURL = create; }
  const text = await blob.text();
  assert.ok(text.includes('my own analysis') && text.includes('"challenges"'));
  for (const f of allFindings) assert.equal(text.includes(f), false, `a finding is in the export: ${f.slice(0, 30)}`);
  assert.doesNotMatch(text, /REF-MARKER/);
  // the saved copy, too
  assert.equal(allFindings.some((f) => JSON.stringify(S.getProgress()).includes(f)), false);
});

test('CH-V4 check-reference-chunks passes a clean dist and fails one with a marker outside the lazy reference chunks', () => {
  const run = (dir) => spawnSync(process.execPath, [fileURLToPath(new URL('./check-reference-chunks.mjs', import.meta.url)), dir], { encoding: 'utf8' });
  // clean: the markers live only in lazy reference chunks
  const clean = path.join(tmp, 'dist-clean');
  write(clean, 'index.html', '<!doctype html><title>x</title>');
  write(clean, 'assets/index-AbCd12.js', 'console.log("app");const x="REF-MARKER-";');
  write(clean, 'assets/ChallengeReference-9xYz.js', 'const loaders={};export default 1;');
  write(clean, 'assets/ch1.reference-Qw3r4T.js', 'export default {"marker":"REF-MARKER-CH1","findings":["x"]}');
  write(clean, 'assets/ch6.reference-Zz9a8B.js', 'export default {"marker":"REF-MARKER-CH6"}');
  const ok = run(clean);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /no reference marker outside a lazy reference chunk/);
  assert.deepEqual(scanDist(clean).leaks, []);
  // leaked into the main bundle
  const leakedJs = path.join(tmp, 'dist-leak-js');
  write(leakedJs, 'index.html', '<!doctype html>');
  write(leakedJs, 'assets/index-AbCd12.js', 'var a="REF-MARKER-CH3";');
  write(leakedJs, 'assets/ch3.reference-Qw3r4T.js', 'export default {"marker":"REF-MARKER-CH3"}');
  const bad = run(leakedJs);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /assets\/index-AbCd12\.js holds REF-MARKER-CH3/);
  // leaked into a page, a style sheet, a source map and a shared chunk that merely looks like a reference
  for (const [rel, text] of [['page.html', '<p>REF-MARKER-CH2</p>'], ['assets/app.css', '/* REF-MARKER-CH4 */'], ['assets/index-x.js.map', '{"sourcesContent":["REF-MARKER-CH5"]}'], ['assets/reference-utils-1a2b.js', 'REF-MARKER-CH1'], ['assets/xch1.reference.json.js', 'x'], ['assets/shared-1a.js', 'REF-MARKER-CH6']]) {
    const dir = path.join(tmp, `dist-${rel.replace(/\W/g, '-')}`);
    write(dir, rel, text);
    const r = scanDist(dir);
    if (rel === 'assets/xch1.reference.json.js') assert.deepEqual(r.leaks, [], 'no marker in it'); else assert.equal(r.leaks.length, 1, rel);
  }
  // a missing dist is an error, not a pass
  assert.throws(() => scanDist(path.join(tmp, 'nope')), /does not exist/);
  assert.equal(run(path.join(tmp, 'nope')).status !== 0, true);
  assert.equal(LAZY_REFERENCE_CHUNK.test('assets/ch1.reference-Qw3r4T.js'), true);
  assert.equal(LAZY_REFERENCE_CHUNK.test('assets/index-AbCd12.js'), false);
  assert.equal('REF-MARKER-CH1 REF-MARKER-CH6'.match(MARKER).length, 2);
});

test('CH-V4b the build runs the check right after vite build, and the new tests are in npm test', () => {
  const pkg = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.scripts.build, /vite build && node scripts\/check-reference-chunks\.mjs/);
  assert.match(pkg.scripts.test, /scripts\/roadmap-challenge-visibility\.test\.mjs/);
});

test('CH-V1b the reference loads only through ChallengeReference.jsx, lazily, and only once it may be revealed', () => {
  const src = fs.readFileSync(new URL('../src/roadmap/ChallengeReference.jsx', import.meta.url), 'utf8');
  assert.match(src, /import\.meta\.glob\('\.\.\/content\/roadmap\/challenges\/\*\.reference\.json', \{ eager: false \}\)/);
  assert.doesNotMatch(src, /eager: true/);
  assert.match(src, /canRevealReference\(progress, ch\.id\)/);
  // the load happens inside the effect that is skipped while the reference is closed
  assert.match(src, /if \(!open\) \{ setRef\(undefined\); return undefined; \}\s*let live = true;[\s\S]*loadReference\(ch\)/);
  assert.match(src, /isn't available yet/);
  const detail = fs.readFileSync(new URL('../src/roadmap/ChallengeDetail.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(detail, /reference\.json|import\.meta\.glob|loadReference/);
  assert.match(detail, /<ChallengeReference ch=\{ch\} progress=\{progress\} \/>/);
});
