// Generates scripts/fixtures/p1p5-baseline.json: what P1-P5, the competency links and the saved-progress
// structures looked like at commit 66e3cce, before the practice tiers (mini-projects and challenges).
//
// Everything is read from the git objects of that commit (`git show 66e3cce:<path>`), never from the working
// tree, so the baseline cannot drift as the code changes. The guard test (roadmap-p1p5-guard.test.mjs) compares
// the current code with it. Run: node scripts/make-p1p5-baseline.mjs
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const COMMIT = '66e3cce';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const git = (...args) => execFileSync('git', args, { cwd: root, maxBuffer: 512 * 1024 * 1024 });

try { git('cat-file', '-e', COMMIT); } catch {
  console.error(`Refusing to run: commit ${COMMIT} is not in this repository (git cat-file -e ${COMMIT} failed).`);
  process.exit(1);
}

const show = (p) => git('show', `${COMMIT}:${p}`);
const inputs = ['src/content/roadmap/curriculum.json', 'src/content/roadmap/ladder.json', 'src/content/roadmap/overrides.json', 'src/roadmap/store.js'];
const blobs = Object.fromEntries(inputs.map((p) => [p, show(p)]));

// The baseline code (ladder, logic, store) goes into a scratch folder under node_modules/.cache, so its
// imports (react) resolve, and so nothing from the working tree's src/ is involved.
const dir = path.join(root, 'node_modules', '.cache', 'p1p5-baseline');
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(path.join(dir, 'src', 'roadmap'), { recursive: true });
fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}\n');
for (const f of ['ladder.js', 'logic.js', 'store.js']) fs.writeFileSync(path.join(dir, 'src', 'roadmap', f), show(`src/roadmap/${f}`));

await import(pathToFileURL(path.join(root, 'scripts', 'lib', 'resolve-hook.mjs')).href);
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };
const load = (f) => import(pathToFileURL(path.join(dir, 'src', 'roadmap', f)).href);
const { mergeLadder } = await load('ladder.js');
const L = await load('logic.js');
const { sanitize, inspectBackup } = await load('store.js');

const cur = mergeLadder(JSON.parse(blobs[inputs[0]]), JSON.parse(blobs[inputs[1]]), JSON.parse(blobs[inputs[2]])).curriculum;
const idx = L.indexCurriculum(cur);
const PIDS = ['P1', 'P2', 'P3', 'P4', 'P5'];
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');

const projects = Object.fromEntries(PIDS.map((id) => [id, cur.projects.find((p) => p.id === id)]));
const competencies = Object.fromEntries(cur.competencies.map((c) => [c.id, { prereqs: c.prereqs, recommended: c.recommended, related: c.related, projects: c.projects }]));

const progress = {};
for (const name of ['p1p5-progress', 'schema2-full']) {
  const raw = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'fixtures', `${name}.json`), 'utf8'));
  const sanitized = sanitize(raw, cur);
  const roundTrip = sanitize(JSON.parse(JSON.stringify(inspectBackup(raw, cur).next)), cur);
  if (JSON.stringify(roundTrip) !== JSON.stringify(sanitized)) throw new Error(`${name}: the baseline does not survive its own round trip`);
  progress[name] = {
    sanitized,
    states: Object.fromEntries(PIDS.map((id) => [id, {
      state: L.projectState(idx, sanitized, id),
      satisfied: L.satisfied(idx, sanitized, id),
      isLocked: L.isLocked(idx, sanitized, id),
      isHeld: L.isHeld(idx, sanitized, id),
    }])),
    views: Object.fromEntries(L.projectViews(idx, sanitized).filter((v) => PIDS.includes(v.id)).map(({ project, ...v }) => [v.id, v])),
  };
}

const out = { commit: COMMIT, inputs: Object.fromEntries(inputs.map((p) => [p, sha(blobs[p])])), projects, competencies, progress };
fs.writeFileSync(path.join(root, 'scripts', 'fixtures', 'p1p5-baseline.json'), `${JSON.stringify(out, null, 2)}\n`);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`Baseline from ${COMMIT}: ${PIDS.length} projects, ${Object.keys(competencies).length} competencies, ${Object.keys(progress).length} progress fixtures.`);
