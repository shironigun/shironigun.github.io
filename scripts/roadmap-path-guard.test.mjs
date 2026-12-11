// PATH-1 (Plan A, Task 5): a repository-wide guard on every path that can write, replace or publish saved progress.
// A new one fails here until it has an entry in scripts/progress-write-registry.json (and a rule row in the plan).
// Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkFiles, collectFiles } from './lib/progress-write-scan.mjs';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const registry = JSON.parse(fs.readFileSync(new URL('./progress-write-registry.json', import.meta.url), 'utf8'));
const real = (file) => ({ file, source: fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8') });
const problems = (files) => checkFiles(files, registry);

test('PATH-1 every file under src/ (and the tooling in scripts/) has no unregistered write path, and no entry has gone stale', () => {
  const files = collectFiles(root);
  assert.ok(files.length > 100, `scanned ${files.length} files`);
  assert.ok(files.some((f) => f.file === 'src/roadmap/store.js') && files.some((f) => f.file === 'src/lib/theme.js'));
  assert.deepEqual(problems(files), []);
});

test('PATH-1 the registry covers paths P1 to P8 and P10 of the plan, and every exemption is narrow', () => {
  const paths = new Set(registry.entries.map((e) => e.path));
  for (const p of ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P10']) assert.ok(paths.has(p), `${p} is registered`);
  for (const e of registry.entries) assert.match(e.path, /^(P([1-9]|10)|non-progress)$/, e.context);
  assert.deepEqual(registry.exemptions.map((e) => [e.file, e.key]), [['src/lib/theme.js', 'theme'], ['src/components/RopeAgent.jsx', 'ropeAgent'], ['src/roadmap/sync.js', 'roadmap-sync']]);
  for (const e of registry.exemptions) assert.ok(e.key && e.operations.length && e.file.includes('/'), 'a file, operations and a key, never the file alone');
});

test('PATH-1b a new component that writes the progress key fails, with the file and line', () => {
  const bad = { file: 'src/roadmap/NewThing.jsx', source: "export default function N() {\n  const x = 1;\n  localStorage.setItem('roadmap-progress', JSON.stringify({}));\n  return null;\n}\n" };
  const p = problems([bad]);
  assert.ok(p.some((x) => x.startsWith('src/roadmap/NewThing.jsx:3 ') && x.includes('storage')), p.join('\n'));
  assert.ok(p.some((x) => x.includes('progress-key')), 'the key literal is caught too');
});

test('PATH-1c a copy of theme.js with an added progress write fails, though its own theme write passes', () => {
  const theme = real('src/lib/theme.js');
  assert.deepEqual(problems([theme]), [], 'the real file passes');
  const bad = { ...theme, source: `${theme.source}\nexport const wipe = () => localStorage.setItem('roadmap-progress', '{}');\n` };
  const p = problems([bad]);
  assert.ok(p.length >= 1 && p.every((x) => x.startsWith('src/lib/theme.js:')), p.join('\n'));
  assert.ok(!p.some((x) => x.includes('localStorage.setItem(KEY, theme)')), 'the theme write itself is still fine');
  const other = { ...theme, source: `${theme.source}\nexport const x = () => localStorage.clear();\n` };
  assert.ok(problems([other]).length >= 1, 'another operation on the same file fails too');
});

test('PATH-1d a RopeAgent.jsx that writes sessionStorage with an unresolvable key fails', () => {
  const rope = real('src/components/RopeAgent.jsx');
  assert.deepEqual(problems([rope]), [], 'the real file passes');
  const bad = { ...rope, source: `${rope.source}\nfunction leak(someVariable) { sessionStorage.setItem(someVariable, '1'); }\n` };
  assert.ok(problems([bad]).some((x) => x.includes('someVariable')), problems([bad]).join('\n'));
  const progress = { ...rope, source: `${rope.source}\nconst K = 'roadmap-progress';\nfunction leak() { sessionStorage.setItem(K, '1'); }\n` };
  assert.ok(problems([progress]).length >= 1, 'a key that resolves to the progress key fails');
});

test('PATH-1e a new file that calls put on an IndexedDB object store or on a Cache fails', () => {
  assert.ok(problems([{ file: 'src/x/a.js', source: "const tx = db.transaction('s', 'readwrite');\nconst store = tx.objectStore('s');\nstore.put({ a: 1 });\n" }]).some((x) => x.includes(':3 idb-mutation')));
  assert.ok(problems([{ file: 'src/x/b.js', source: "const cache = await caches.open('v1');\nawait cache.put(req, res);\n" }]).some((x) => x.includes('idb-mutation')));
  assert.ok(problems([{ file: 'src/x/c.js', source: "indexedDB.open('db');\n" }]).some((x) => x.includes('idb-cache')));
  assert.ok(problems([{ file: 'src/x/d.js', source: "cache.addAll(urls);\n" }]).some((x) => x.includes('idb-mutation')));
  assert.deepEqual(problems([{ file: 'src/x/e.js', source: "const listeners = new Set();\nlisteners.add(fn);\nlisteners.delete(fn);\n" }]), [], 'ordinary Set use is not flagged');
});

test('PATH-1f the real sync.js passes; a copy with an added progress write fails', () => {
  const sync = real('src/roadmap/sync.js');
  assert.deepEqual(problems([sync]), []);
  const bad = { ...sync, source: `${sync.source}\nlocalStorage.setItem('roadmap-progress', '{}');\n` };
  assert.ok(problems([bad]).length >= 1);
  const gist = { ...sync, source: `${sync.source}\nfetch('https://api.github.com/gists/x', { method: 'PATCH' });\n` };
  assert.ok(problems([gist]).some((x) => x.includes('sync-write')), 'a new gist write fails');
});

test('PATH-1g new state-replacing calls, new restore-style exports from store.js and new assignments to state fail', () => {
  assert.ok(problems([{ file: 'src/roadmap/NewPanel.jsx', source: 'onClick={() => applyBackup(x)}\n' }]).some((x) => x.includes('state-call')));
  assert.ok(problems([real('src/roadmap/store.js')]).length === 0);
  const store = real('src/roadmap/store.js');
  assert.ok(problems([{ ...store, source: `${store.source}\nexport function restoreEverything() { state = {}; }\n` }]).some((x) => x.includes('store-export')));
  assert.ok(problems([{ ...store, source: `${store.source}\nfunction sneaky() { state = empty(); }\n` }]).some((x) => x.includes('state-assign')));
  assert.ok(problems([{ ...store, source: `${store.source}\nconst again = 1; // state = ignored in a comment\n` }]).length === 0, 'comments are ignored');
});
