// A test file that is not in the package.json "test" script never runs in CI. This guard lists the roadmap test files
// on disk and the files named in the script, so a new test cannot be forgotten. Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const { testWiringErrors } = await import('../src/roadmap/model.js');
const script = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.test;
const files = fs.readdirSync(new URL('.', import.meta.url)).filter((f) => /^roadmap-.*\.test\.mjs$/.test(f)).map((f) => `scripts/${f}`);

test('T-GUARD every scripts/roadmap-*.test.mjs file is named in the package.json test script', () => {
  assert.ok(files.length >= 19, `found ${files.length} roadmap test files`);
  assert.deepEqual(testWiringErrors(script, files), []);
  for (const f of ['scripts/roadmap-model.test.mjs', 'scripts/roadmap-migration.test.mjs', 'scripts/roadmap-test-guard.test.mjs']) assert.ok(files.includes(f) && script.includes(f), f);
});

test('T-GUARD it fails when a test file is missing from the script (checked on an in-memory copy of the script)', () => {
  const without = script.replace('scripts/roadmap-migration.test.mjs', '');
  const errs = testWiringErrors(without, files);
  assert.equal(errs.length, 1);
  assert.match(errs[0].subject, /roadmap-migration\.test\.mjs/);
  assert.equal(testWiringErrors(script, [...files, 'scripts/roadmap-forgotten.test.mjs']).length, 1);
});

test('T-GUARD roadmap-check wires the model checks (the build runs them before the tests)', () => {
  const check = fs.readFileSync(new URL('./roadmap-check.mjs', import.meta.url), 'utf8');
  assert.match(check, /runModelChecks\(/);
  const build = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.build;
  assert.ok(build.indexOf('scripts/roadmap-check.mjs') < build.indexOf('npm test'));
});
