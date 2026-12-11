// Plan A, Task 10: the simulator report header (S3-5). The site checks the SHAPE of a pasted header block, stores
// { runId, kitVersion, variant, reportHash } under progress.projects.M3.evidenceRun, and never claims more than the paste
// states. Run: npm test. Pure functions plus the store with a stand-in localStorage; nothing touches a browser.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const storage = new Map();
globalThis.localStorage = { getItem: (k) => (storage.has(k) ? storage.get(k) : null), setItem: (k, v) => { storage.set(k, String(v)); }, removeItem: (k) => storage.delete(k) };
globalThis.window = { addEventListener() {}, removeEventListener() {} };

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const S = await import('../src/roadmap/store.js');
const R = await import('../src/roadmap/simulatorReport.js');

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const build = (kitUrl) => {
  const practice = read('practice.json');
  practice.miniProjects = practice.miniProjects.map((m) => (m.id === 'M3' ? { ...m, kitUrl } : m));
  return mergeLadder(read('curriculum.json'), read('ladder.json'), read('overrides.json'), practice).curriculum;
};
const notReady = build('');
const ready = build('https://example.test/opskit');
assert.equal(read('practice.json').miniProjects.find((m) => m.id === 'M3').kitUrl, '', 'the real content has no kit yet');
S.initStore(ready);

const HASH = 'a'.repeat(64);
const header = (o = {}) => {
  const f = { line: 'opskit-report/1', run: 'run-2026-0001', kit: '1.2.3', variant: 'Externally sealed', hash: HASH, ...o };
  return [f.line, f.run !== null && `run: ${f.run}`, f.kit !== null && `kit: ${f.kit}`, f.variant !== null && `variant: ${f.variant}`, f.hash !== null && `report_sha256: ${f.hash}`].filter((x) => x !== null && x !== false && x !== undefined).join('\n');
};
const good = { runId: 'run-2026-0001', kitVersion: '1.2.3', variant: 'Externally sealed', reportHash: HASH };

test('S3-5 a valid header block is read; a pasted report with more below it works too, and line endings do not matter', () => {
  assert.deepEqual(R.parseReportHeader(header()), { ok: true, run: good });
  assert.deepEqual(R.parseReportHeader(`\n\n${header()}\n\nThe rest of the report follows here.\nrun: not-part-of-the-header`).run, good);
  assert.deepEqual(R.parseReportHeader(header().replace(/\n/g, '\r\n')).run, good);
  for (const variant of R.REPORT_VARIANTS) assert.equal(R.parseReportHeader(header({ variant })).ok, true, variant);
  assert.equal(R.parseReportHeader(header({ kit: '2.0.0-rc.1+build.5' })).ok, true, 'semver with a pre-release and build');
  assert.equal(R.parseReportHeader(header({ hash: 'AB'.repeat(32) })).run.reportHash, 'ab'.repeat(32), 'the hash is stored in lower case');
});

test('S3-5 a malformed header is rejected with a reason: bad variant, bad hash, a missing line, and the other shape rules', () => {
  const bad = {
    'a bad variant': header({ variant: 'Externally Sealed' }),
    'an unknown variant': header({ variant: 'Proctored' }),
    'a short hash': header({ hash: 'a'.repeat(63) }),
    'a long hash': header({ hash: 'a'.repeat(65) }),
    'a non-hex hash': header({ hash: `${'a'.repeat(63)}g` }),
    'no format line': header({ line: 'run report' }),
    'a wrong format version': header({ line: 'opskit-report/2' }),
    'no run line': header({ run: null }),
    'no kit line': header({ kit: null }),
    'no variant line': header({ variant: null }),
    'no hash line': header({ hash: null }),
    'a run id that is too short': header({ run: 'abc' }),
    'a run id with capitals': header({ run: 'RUN-2026-0001' }),
    'a run id that is too long': header({ run: 'a'.repeat(41) }),
    'a kit version that is not semver': header({ kit: '1.2' }),
    'a kit version with a leading zero': header({ kit: '01.2.3' }),
    'a duplicate line': `${header()}\nrun: run-2026-0002`,
    'an empty paste': '',
    'only spaces': '   \n  ',
    'not text at all': undefined,
  };
  for (const [what, text] of Object.entries(bad)) {
    const r = R.parseReportHeader(text);
    assert.equal(r.ok, false, what);
    assert.ok(typeof r.reason === 'string' && r.reason.length > 0, `${what}: gives a reason`);
    assert.equal(r.run, undefined, `${what}: nothing to store`);
  }
});

test('S3-5 stored through update: a valid header is stored; a rejected one stores nothing; sanitize keeps a valid evidenceRun and drops a malformed one', () => {
  const save = (text) => { const r = R.parseReportHeader(text); if (!r.ok) return false; S.update((d) => { d.projects.M3 = { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...d.projects.M3 }; d.projects.M3.evidenceRun = r.run; }); return true; };
  const before = JSON.stringify(S.getProgress());
  assert.equal(save(header({ variant: 'nope' })), false);
  assert.equal(save(header({ hash: 'zz' })), false);
  assert.equal(save(header({ run: null })), false);
  assert.equal(JSON.stringify(S.getProgress()), before, 'a malformed header changed nothing');
  assert.equal(save(header()), true);
  assert.deepEqual(S.getProgress().projects.M3.evidenceRun, good);
  assert.deepEqual(JSON.parse(storage.get('roadmap-progress')).projects.M3.evidenceRun, good, 'saved in the browser');
  // sanitize (load, import, sync all go through it)
  const exported = JSON.parse(JSON.stringify(S.getProgress()));
  assert.deepEqual(S.sanitize(exported, ready).projects.M3.evidenceRun, good);
  assert.deepEqual(S.inspectBackup(exported, ready).next.projects.M3.evidenceRun, good);
  for (const evidenceRun of [{ ...good, variant: 'x' }, { ...good, reportHash: 'abc' }, { ...good, runId: 'A' }, { ...good, kitVersion: 'v1' }, { runId: good.runId }, 'junk', [], null, 7]) {
    const out = S.sanitize({ ...exported, projects: { M3: { ...exported.projects.M3, evidenceRun } } }, ready);
    assert.equal('evidenceRun' in out.projects.M3, false, `dropped: ${JSON.stringify(evidenceRun)}`);
    assert.equal(out.projects.M3.status, 'not-started', 'the rest of the project is kept');
  }
  // extra fields are not carried along
  assert.deepEqual(S.sanitize({ ...exported, projects: { M3: { ...exported.projects.M3, evidenceRun: { ...good, extra: 'x' } } } }, ready).projects.M3.evidenceRun, good);
  // it lives on a simulation project only
  assert.equal('evidenceRun' in (S.sanitize({ ...exported, projects: { M1: { status: 'not-started', evidenceRun: good } } }, ready).projects.M1 || {}), false);
});

test('S3-5 the box is offered only once the kit is ready, and no write can store a report before that', () => {
  const m3 = (cur) => cur.projects.find((p) => p.id === 'M3');
  const m1 = (cur) => cur.projects.find((p) => p.id === 'M1');
  assert.equal(L.reportBoxOffered(m3(notReady)), false, 'kitUrl is empty: not offered');
  assert.equal(L.reportBoxOffered(m3(ready)), true);
  assert.equal(L.reportBoxOffered(m1(ready)), false, 'M1 has no simulator report');
  const progress = (extra = {}) => ({ comps: {}, projects: { M3: { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...extra }, M1: { status: 'not-started', deliverables: {}, link: '', validatedBy: '', ...extra } } });
  for (const [name, cur, id, stored] of [['kit not ready', notReady, 'M3', false], ['kit ready', ready, 'M3', true], ['not a simulation', ready, 'M1', false]]) {
    const idx = L.indexCurriculum(cur);
    const before = progress();
    const next = progress({ evidenceRun: good });
    L.enforceWrite(idx, before, next);
    assert.equal(Boolean(next.projects[id].evidenceRun), stored, name);
  }
  // what is already stored stays, and cannot be changed, while the kit is not ready
  const idx = L.indexCurriculum(notReady);
  const next = progress({ evidenceRun: { ...good, runId: 'run-other-0002' } });
  L.enforceWrite(idx, progress({ evidenceRun: good }), next);
  assert.deepEqual(next.projects.M3.evidenceRun, good);
});

test('S3-5 the site says exactly what the paste states, and that it does not check it', () => {
  assert.equal(R.reportStatement(good), 'Pasted simulator report states: Externally sealed (run run-2026-0001, kit 1.2.3). This site does not verify the report or its signatures.');
  assert.equal(R.reportStatement({ ...good, variant: 'honour system' }), 'Pasted simulator report states: honour system (run run-2026-0001, kit 1.2.3). This site does not verify the report or its signatures.');
});

// ── A static scan: no copy or code about the simulator report uses the words "verified" or "authentic". ──
// It reads every text file under src/ that deals with the report (the format name, evidenceRun, the words "simulator
// report" or "simulator kit"), so the files it covers are found, not listed by hand. Other files that use the word
// about other things (the case studies) are out of scope.
const SRC = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : /\.(jsx?|mjs|json|css|md)$/.test(d.name) ? [path.join(dir, d.name)] : []));
const TOPIC = /opskit|evidenceRun|simulator report|simulator kit/i;
const BANNED = /\b(verified|verifies|verify(?!\s+the report or its signatures)|authentic\w*)\b/i;
test('S3-5 static scan: no file under src/ that deals with the simulator report says "verified" or "authentic"', () => {
  const covered = walk(SRC).map((f) => ({ f: path.relative(SRC, f).replace(/\\/g, '/'), text: fs.readFileSync(f, 'utf8') })).filter((x) => TOPIC.test(x.text));
  const names = covered.map((x) => x.f);
  for (const must of ['roadmap/simulatorReport.js', 'roadmap/ProjectDetail.jsx', 'roadmap/store.js', 'roadmap/logic.js']) assert.ok(names.includes(must), `the scan covers ${must}`);
  const hits = covered.flatMap((x) => x.text.split('\n').map((line, i) => ({ f: x.f, i: i + 1, line })).filter((l) => BANNED.test(l.line)));
  assert.deepEqual(hits, [], `found: ${hits.map((h) => `${h.f}:${h.i}`).join(', ')}`);
  console.log(`# static scan covers ${names.length} files: ${names.join(', ')}`);
});
