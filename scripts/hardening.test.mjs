// Optional hardening after the v1.4.0 CodeQL review (docs/security/codeql-dispositions.md).
//   HD-1  esc() escapes the double quote, so its output is safe in text and in href="..."
//   HD-2  tex() escapes in one pass: no double-escaping of the braces in \textbackslash{}
//   HD-3  the three components carry the inline unsafe-id guard before their first progress-map[id] access
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { esc, tex } from '../resume/escape.mjs';

test('HD-1 esc escapes ampersand, angle brackets and double quotes', () => {
  assert.equal(esc('a "b" & <c>'), 'a &quot;b&quot; &amp; &lt;c&gt;');
  assert.equal(esc('Tom & Jerry'), 'Tom &amp; Jerry');
});

test('HD-1 esc output is attribute-safe for a URL with & and "', () => {
  const out = esc('https://x.test/?a=1&b="2"');
  assert.equal(out, 'https://x.test/?a=1&amp;b=&quot;2&quot;');
  assert.ok(!out.includes('"'));
  assert.ok(!/&(?!amp;|lt;|gt;|quot;)/.test(out));
});

test('HD-1 esc keeps the curly-quote normalisation and the order (& first)', () => {
  assert.equal(esc('it’s ‘x’'), "it's 'x'");
  assert.equal(esc('&quot;'), '&amp;quot;');
});

test('HD-2 tex escapes every special character once', () => {
  assert.equal(
    tex('C:\\path & 50% $5 #1 a_b {x} ~ ^'),
    'C:\\textbackslash{}path \\& 50\\% \\$5 \\#1 a\\_b \\{x\\} \\textasciitilde{} \\textasciicircum{}',
  );
});

test('HD-2 tex does not double-escape the braces it inserts', () => {
  assert.equal(tex('\\'), '\\textbackslash{}');
  assert.ok(!tex('a\\b').includes('\\textbackslash\\{'));
  assert.equal(tex('~^'), '\\textasciitilde{}\\textasciicircum{}');
});

test('HD-2 tex leaves plain text unchanged and keeps the other transforms', () => {
  assert.equal(tex('Plain text, 100 words.'), 'Plain text, 100 words.');
  assert.equal(tex('a – b'), 'a -- b');
  assert.equal(tex('“q” it’s'), "``q'' it's");
  assert.equal(tex('X®'), 'X\\textsuperscript{\\textregistered}');
});

const GUARD = (v) => new RegExp(`if \\(${v} === '__proto__' \\|\\| ${v} === 'constructor' \\|\\| ${v} === 'prototype'\\) return;`);
const guarded = [
  ['src/roadmap/ProjectDetail.jsx', 'id', /\bdd\.projects\[id\]/],
  ['src/roadmap/CompetencyDetail.jsx', 'id', /\bd\.comps\[id\]/],
  ['src/roadmap/SessionLog.jsx', 'refId', /\bd\.(comps|projects)\[refId\]/],
];

for (const [file, v, access] of guarded) {
  test(`HD-3 ${file} has the inline guard before every ${v} write in an update callback`, () => {
    const src = fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    // Each update/edit callback body: from "update((x) => {" to the next "update(" or end; the guard must precede the first access.
    const parts = src.split(/\bupdate\(\((?:d|dd)\) => \{/).slice(1);
    let checked = 0;
    for (const part of parts) {
      const body = part.split(/\bupdate\(/)[0];
      const m = access.exec(body);
      if (!m) continue;
      checked += 1;
      const g = GUARD(v).exec(body);
      assert.ok(g, `${file}: callback indexes the map by ${v} without the guard`);
      assert.ok(g.index < m.index, `${file}: guard must come before the first ${v} access`);
    }
    assert.ok(checked >= 1, `${file}: no callbacks found`);
    assert.ok(GUARD(v).test(src));
  });
}
