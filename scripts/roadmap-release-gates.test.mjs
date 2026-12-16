// Batch 8b (B8-7): the existence guard for the release gate matrix, docs/roadmap-plan/batch-8/gates.md. It fails when
//   - a test file the matrix names is not in the package.json "test" script,
//   - a test ID the matrix names is not a real, registered test('<ID> ...') call in that file (a string anywhere is not enough),
//   - one of the 20 acceptance lines (copied from the tabs-final audit) is missing from the matrix, or has no proof,
//   - one of the carried built-app checks is missing, or a scenario row has an empty built-app result.
// The check is a pure function over the matrix text, the test list and a file reader, so it is proved on mutated copies too.
// Run: npm test. In memory only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const text = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const MATRIX = 'docs/roadmap-plan/batch-8/gates.md';
const AUDIT = 'docs/roadmap-plan/roadmap-audit-2026-12-14-tabs-final.md';

// The 20 lines of "Cross-tab acceptance checks (release gates)": the indented bullets of that section.
export function acceptanceLines(audit) {
  const section = audit.split('## Cross-tab acceptance checks (release gates)')[1].split(/\n## /)[0];
  return section.split(/\r?\n/).filter((l) => /^ {2}- /.test(l)).map((l) => l.replace(/^ {2}- /, '').trim());
}
export const testScriptFiles = (pkg) => new Set(JSON.parse(pkg).scripts.test.split(/\s+/).filter((t) => t.endsWith('.test.mjs')));
// A registered test: a line that begins with test( and the ID as the first word of its title. Not test.skip, not a comment.
export const registersTest = (source, id) => new RegExp(`(?:^|\\n)[ \\t]*test\\(\\s*['"\`]${id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\\s'"\`])`).test(source);

// Rows of the four tables that carry the 20 lines: [statement, proof, kind, last cell] per row.
export function rows(md) {
  const out = [];
  for (const line of md.split(/\r?\n/)) {
    if (!line.startsWith('|') || /^\|[-| ]+\|$/.test(line) || /^\| (Statement|Check) /.test(line)) continue;
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    out.push(cells);
  }
  return out;
}
export const refs = (proofCell) => proofCell.split(';').map((g) => {
  const toks = [...g.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
  const file = toks.find((t) => t.endsWith('.test.mjs'));
  return { file, ids: toks.filter((t) => t !== file) };
});

export function check(md, { audit, pkg, read }) {
  const errors = [];
  const listed = testScriptFiles(pkg);
  const all = rows(md);
  const wanted = acceptanceLines(audit);
  if (wanted.length !== 20) errors.push(`the audit section has ${wanted.length} lines, expected 20`);
  for (const line of wanted) {
    const row = all.find((r) => r[0] === line);
    if (!row) { errors.push(`acceptance line missing from the matrix: ${line}`); continue; }
    if (!refs(row[1]).some((r) => r.file && r.ids.length)) errors.push(`no proving test named for: ${line}`);
  }
  for (const row of rows(md.split('## Carried')[0])) {
    const proof = row[1] || '';
    if (!proof.includes('.test.mjs')) continue; // the carried-checks table names a test only in prose, after this point
    for (const { file, ids } of refs(proof)) {
      if (!file) { errors.push(`a proof names IDs without a file: ${proof}`); continue; }
      if (!listed.has(file)) errors.push(`${file} is not in the package.json test script`);
      let src = '';
      try { src = read(file); } catch { errors.push(`${file} does not exist`); continue; }
      for (const id of ids) if (!registersTest(src, id)) errors.push(`${file} has no registered test('${id} ...')`);
    }
  }
  // The six scenarios and the carried checks: a built-app result cell that is not empty.
  const scen = md.split('## Scenarios')[1]?.split('## Carried')[0] || '';
  const scenRows = rows(scen);
  if (scenRows.filter((r) => r.length === 4).length !== 6) errors.push('the Scenarios table must have 6 rows');
  for (const r of scenRows) if (r.length === 4 && !r[3]) errors.push(`no built-app result cell for: ${r[0]}`);
  const carried = md.split('## Carried')[1] || '';
  for (const [needle, name] of [['1888', 'Fit zoom at 1888 px'], ['P2 and P4', 'the P2 and P4 hubs'], ['phone width', 'the Map at phone width']]) if (!carried.includes(needle)) errors.push(`carried check missing: ${name}`);
  for (const r of rows(carried)) if (!r[2]) errors.push(`no result cell for the carried check: ${r[0]}`);
  return errors;
}

const real = () => ({ audit: text(AUDIT), pkg: text('package.json'), read: (f) => text(f) });

test('GATES-GUARD the matrix names the 20 acceptance lines, every named file is in npm test and every named ID is a registered test', () => {
  const md = text(MATRIX);
  assert.equal(acceptanceLines(text(AUDIT)).length, 20, '4 order, 7 progress, 3 wording and 6 scenarios');
  assert.deepEqual(check(md, real()), []);
  const named = rows(md.split('## Carried')[0]).flatMap((r) => (r[1] || '').includes('.test.mjs') ? refs(r[1]).flatMap((x) => x.ids.map((id) => `${x.file}:${id}`)) : []);
  assert.ok(new Set(named).size >= 50, `the matrix names ${new Set(named).size} distinct tests`);
});

test('GATES-GUARD it fails on each kind of drift (checked on in-memory copies, never on the files)', () => {
  const md = text(MATRIX); const ctx = real();
  const bad = (m, c = ctx) => check(m, c);
  // a renamed test ID: rewrite the matrix reference and, separately, the test file
  assert.ok(bad(md.replace('`TAB-FILTER`', '`TAB-FILTER-RENAMED`')).some((e) => /TAB-FILTER-RENAMED/.test(e)), 'an ID the file does not register');
  const renamed = (f) => (name) => (name === f ? text(f).replace("test('TAB-FILTER ", "test('TAB-FILTER-RENAMED ") : text(name));
  assert.ok(bad(md, { ...ctx, read: renamed('scripts/roadmap-tabs.test.mjs') }).some((e) => /TAB-FILTER/.test(e)), 'a test renamed in its file');
  // a test that is only a string in the file, not a registration
  const asString = (name) => (name === 'scripts/roadmap-tabs.test.mjs' ? text(name).replace(/(^|\n)test\('TAB-FILTER /, "$1// test('TAB-FILTER ") : text(name));
  assert.ok(bad(md, { ...ctx, read: asString }).some((e) => /TAB-FILTER/.test(e)), 'a commented-out test');
  const skipped = (name) => (name === 'scripts/roadmap-tabs.test.mjs' ? text(name).replace(/(^|\n)test\('TAB-FILTER /, "$1test.skip('TAB-FILTER ") : text(name));
  assert.ok(bad(md, { ...ctx, read: skipped }).some((e) => /TAB-FILTER/.test(e)), 'a skipped test');
  // a file dropped from the npm test list
  assert.ok(bad(md, { ...ctx, pkg: ctx.pkg.replace('scripts/roadmap-tabs.test.mjs ', '') }).some((e) => /roadmap-tabs.test.mjs is not in the package.json/.test(e)));
  // a missing file
  assert.ok(bad(md.replace('scripts/roadmap-tabs.test.mjs', 'scripts/roadmap-nope.test.mjs')).length > 0);
  // a deleted acceptance row, and a row left without a proof
  const lines = md.split('\n'); const i = lines.findIndex((l) => l.startsWith('| "Needs X first" is identical everywhere.'));
  assert.ok(i > 0);
  assert.ok(bad(lines.filter((_, n) => n !== i).join('\n')).some((e) => /Needs X first/.test(e)));
  assert.ok(bad(lines.map((l, n) => (n === i ? l.replace(/\| `scripts[^|]*\|/, '| none |') : l)).join('\n')).some((e) => /no proving test/.test(e)));
  // an emptied built-app cell and a dropped carried check
  const emptied = md.replace(/(tick a shared unit, and every view updates; \|[^\n]*\|)[^|\n]*\|/, '$1  |'); // blank the last cell, whatever it holds
  assert.notEqual(emptied, md, 'the mutation found the row');
  assert.ok(bad(emptied).some((e) => /no built-app result/.test(e)));
  assert.ok(bad(md.replace(/1888/g, 'wide')).some((e) => /carried check missing/.test(e)));
  // the registration test itself
  assert.equal(registersTest("test('A-1 text', () => {})", 'A-1'), true);
  assert.equal(registersTest("// test('A-1 text'", 'A-1'), false);
  assert.equal(registersTest("const s = \"test('A-1 \";", 'A-1'), false);
  assert.equal(registersTest("test('A-10 text'", 'A-1'), false);
});
