// Plan A, Task 12: the challenge materials and references that practice.json points at. The materials are the public
// inputs a learner works from; the references are the answers (public in the source, shown only after a submission).
// These tests check shape and safety only; they never state what a reference says.
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const dir = path.join(root, 'src/content/roadmap/challenges');
const practice = JSON.parse(fs.readFileSync(path.join(root, 'src/content/roadmap/practice.json'), 'utf8'));
const challenges = practice.challenges;
const readText = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const readJson = (f) => JSON.parse(readText(f));
// What each brief fixes: the number of numbered items the materials must hold. Others only need at least one.
const ITEMS_FIXED_BY_BRIEF = { CH1: 10, CH3: 25, CH4: 8 };

test('PV-7 every challenge has a materials file and a reference file that exist and parse, and nothing else is in the folder', () => {
  assert.ok(challenges.length >= 6);
  const expected = new Set();
  for (const ch of challenges) {
    for (const f of [ch.materials, ch.reference]) {
      expected.add(f);
      assert.ok(fs.existsSync(path.join(dir, f)), `${ch.id}: ${f} exists`);
      assert.doesNotThrow(() => readJson(f), `${ch.id}: ${f} parses`);
    }
    assert.match(ch.materials, /^ch\d+\.materials\.json$/);
    assert.match(ch.reference, /^ch\d+\.reference\.json$/);
  }
  assert.deepEqual(fs.readdirSync(dir).sort(), [...expected].sort(), 'the folder holds only the files practice.json names');
});

test('PV-8 every reference has findings: a non-empty list of non-empty strings (CH6: exactly ten)', () => {
  for (const ch of challenges) {
    const ref = readJson(ch.reference);
    assert.ok(Array.isArray(ref.findings) && ref.findings.length > 0, `${ch.id}: findings is non-empty`);
    for (const [i, f] of ref.findings.entries()) assert.ok(typeof f === 'string' && f.trim().length > 0, `${ch.id}: finding ${i + 1} is a non-empty string`);
    if (ch.format === 'qa10') assert.equal(ref.findings.length, 10, `${ch.id}: one entry per question`);
    // optional rubric guidance: unique keys, each one a key of the challenge's own rubric, with guidance text
    if (ref.rubric !== undefined) {
      assert.ok(Array.isArray(ref.rubric), `${ch.id}: rubric is a list`);
      const keys = ref.rubric.map((r) => r.key);
      assert.equal(new Set(keys).size, keys.length, `${ch.id}: rubric keys are unique`);
      for (const r of ref.rubric) {
        assert.ok(ch.rubric.some((x) => x.key === r.key), `${ch.id}: rubric key ${r.key} is in the challenge's rubric`);
        assert.ok(typeof r.guidance === 'string' && r.guidance.trim(), `${ch.id}: ${r.key} has guidance`);
      }
    }
  }
});

test('PV-11 every reference carries its own id and exactly REF-MARKER-<id>', () => {
  for (const ch of challenges) {
    const ref = readJson(ch.reference);
    assert.equal(ref.id, ch.id);
    assert.equal(ref.marker, `REF-MARKER-${ch.id}`);
    assert.equal((readText(ch.reference).match(/REF-MARKER-[A-Za-z0-9_-]+/g) || []).length, 1, `${ch.id}: the marker appears once`);
  }
});

test('M12-1 materials shape: matching id, an intro, items numbered 1..n, titled text parts, and the count the brief fixes', () => {
  const isText = (x) => typeof x === 'string' && x.trim().length > 0;
  for (const ch of challenges) {
    const m = readJson(ch.materials);
    assert.equal(m.id, ch.id);
    assert.ok(isText(m.intro), `${ch.id}: intro`);
    assert.ok(Array.isArray(m.items) && m.items.length > 0, `${ch.id}: items`);
    m.items.forEach((it, i) => {
      assert.equal(it.n, i + 1, `${ch.id}: item ${i + 1} is numbered ${i + 1}`);
      assert.ok(isText(it.label), `${ch.id} item ${it.n}: label`);
      assert.ok(Array.isArray(it.parts) && it.parts.length > 0, `${ch.id} item ${it.n}: parts`);
      for (const p of it.parts) assert.ok(isText(p.title) && isText(p.text), `${ch.id} item ${it.n}: a part has a title and text`);
    });
    for (const doc of m.documents || []) assert.ok(isText(doc.title) && isText(doc.text), `${ch.id}: a document has a title and text`);
    for (const n of m.notes || []) assert.ok(isText(n), `${ch.id}: a note is text`);
    const known = new Set(['id', 'intro', 'documents', 'items', 'notes']);
    assert.deepEqual(Object.keys(m).filter((k) => !known.has(k)), [], `${ch.id}: no unknown top-level key`);
    if (ITEMS_FIXED_BY_BRIEF[ch.id]) assert.equal(m.items.length, ITEMS_FIXED_BY_BRIEF[ch.id], `${ch.id}: the brief fixes the number of items`);
  }
  // the brief numbers the test relies on are still the ones in practice.json
  assert.match(challenges.find((c) => c.id === 'CH1').brief, /ten outputs/);
  assert.match(challenges.find((c) => c.id === 'CH3').brief, /25-item/);
  assert.match(challenges.find((c) => c.id === 'CH4').brief, /eight tools/);
});

test('M12-2 no reference text and no marker appears in any materials file', () => {
  for (const ch of challenges) {
    const materials = readText(ch.materials);
    assert.doesNotMatch(materials, /REF-MARKER/);
    const ref = readJson(ch.reference);
    const texts = [...ref.findings, ...(ref.rubric || []).map((r) => r.guidance)];
    const flat = JSON.stringify(readJson(ch.materials));
    for (const t of texts) {
      assert.equal(flat.includes(JSON.stringify(t).slice(1, -1)), false, `${ch.id}: a reference string is inside the materials`);
      // and no long run of the reference (a copied sentence) either
      for (const sentence of t.split(/(?<=[.;:])\s+/).filter((s) => s.length > 60)) assert.equal(materials.includes(sentence), false, `${ch.id}: a reference sentence is inside the materials`);
    }
  }
});

test('M12-3 the banned-words rule from the practice copy holds over every new file: no product or employer wording, no dashes', () => {
  for (const ch of challenges) {
    for (const f of [ch.materials, ch.reference]) {
      const text = readText(f);
      assert.doesNotMatch(text, /—|–/, `${f}: no em or en dashes`);
      assert.doesNotMatch(text, /dealer|dealership|rooftop|\bVINs?\b|\bBDC\b|\bDMS\b|service advisor|TargetCRM|Notify360|SaaS|Perseus|Constellation|Mahmood|Shironigun/i, `${f}: banned wording`);
      assert.doesNotMatch(text, /\bCRM\b|vehicle|automotive|\bcars?\b/i, `${f}: no industry wording`);
    }
  }
});

test('M12-4 data in the files is fictional: no real-looking contact detail', () => {
  for (const ch of challenges) {
    const text = readText(ch.materials) + readText(ch.reference);
    assert.doesNotMatch(text, /@(?!example\.(com|org|net))[a-z0-9-]+\.[a-z]{2,}/i, `${ch.id}: an email address that is not on example.com`);
    assert.doesNotMatch(text, /\b\d{3}[-. ]\d{3}[-. ]\d{4}\b/, `${ch.id}: a phone number`);
    assert.doesNotMatch(text, /https?:\/\//, `${ch.id}: a link`);
  }
});

test('M12-5 the drawer loads materials through its own glob, never a reference, and shows them once the clock runs', () => {
  const materials = fs.readFileSync(path.join(root, 'src/roadmap/ChallengeMaterials.jsx'), 'utf8');
  assert.match(materials, /import\.meta\.glob\('\.\.\/content\/roadmap\/challenges\/\*\.materials\.json', \{ eager: false \}\)/);
  assert.doesNotMatch(materials, /\.reference\.json|loadReference|ChallengeReference/);
  const detail = fs.readFileSync(path.join(root, 'src/roadmap/ChallengeDetail.jsx'), 'utf8');
  assert.match(detail, /import ChallengeMaterials from '\.\/ChallengeMaterials'/);
  assert.match(detail, /const showMaterials = Boolean\(draft\) \|\| submitted\.length > 0 \|\| ch\?\.format === 'qa10'/);
  assert.match(detail, /showMaterials \? <ChallengeMaterials ch=\{ch\} \/>/);
  // the materials loader never mentions the marker
  assert.doesNotMatch(materials, /REF-MARKER/);
});
