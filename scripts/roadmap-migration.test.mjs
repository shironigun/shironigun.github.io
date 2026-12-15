// Batch 1 progress migration (schema 2 and 3 to 4), inside sanitize: additive keys, ticks of resources that leave the
// catalogue kept aside instead of dropped, one place per tick, and nothing else touched. Run: npm test.
// Everything is in memory: a stand-in localStorage and window. Nothing touches a browser or the network.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder } = await import('../src/roadmap/ladder.js');
const S = await import('../src/roadmap/store.js');
const M = await import('../src/roadmap/model.js');
const { syncDecision } = await import('../src/roadmap/sync.js');
const { readSpec, retiredTarget } = await import('./lib/spec-parse.mjs');

const content = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const fixture = (f) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), 'utf8'));
const cur = mergeLadder(content('curriculum.json'), content('ladder.json'), content('overrides.json'), content('practice.json')).curriculum;
const clone = (x) => structuredClone(x);
const json = (x) => JSON.stringify(x);
// The 17 resources Batch 2 retires (12 topic verdicts after the owner's decisions 4 and 5, and 5 global removals). The schema-3 fixtures tick
// every resource of the pre-Batch-2 catalogue, so `full` rebuilds that catalogue (the retired ids as bare records, the 10 NEW ones left out)
// and `reduced` is the real catalogue: loading a pre-Batch-2 tick file against it is the real retirement path.
const spec = readSpec(fileURLToPath(new URL('..', import.meta.url)));
const absent = [...retiredTarget(spec)].sort();
const fresh = new Set(spec.newDefs.map((n) => n.id));
const full = { ...cur, resources: [...cur.resources.filter((r) => !fresh.has(r.id)), ...absent.map((id) => ({ id }))] };
const reduced = cur;
const SCHEMA3_KEYS = ['comps', 'topics', 'projects', 'focus', 'sessions', 'prefs', 'meta', 'ladder', 'challenges', 'challengeReset', 'pillarBaseline', 'updated', 'curriculum'];
const sameKeys = (a, b, keys = SCHEMA3_KEYS) => { for (const k of keys) assert.equal(json(a[k]), json(b[k]), `${k} differs`); };

test('MIG-0 Batch 2 retires 17 resources: none is in the catalogue now, all were in the schema-3 all-ticked fixture', () => {
  assert.equal(absent.length, 17);
  assert.ok(absent.every((id) => !cur.resources.some((r) => r.id === id)));
  assert.ok(absent.every((id) => id in fixture('schema3-all-ticked.json').resources));
  assert.equal(full.resources.length, 558);
});

test('T-M2 a schema-2 file loads as schema 4: units empty, every schema-3 key as today, idempotent', () => {
  const raw = fixture('schema2-full.json'); assert.equal(raw.schema, 2);
  const out = S.sanitize(raw, cur);
  assert.equal(out.schema, 4); assert.deepEqual(out.units, {});
  const was = fixture('p1p5-baseline.json').progress['schema2-full'].sanitized;
  for (const k of ['comps', 'projects', 'sessions', 'ladder', 'prefs', 'resources', 'topics', 'focus', 'pillarBaseline', 'meta']) assert.equal(json(out[k]), json(was[k]), k);
  assert.deepEqual(S.sanitize(out, cur), out, 'I1 idempotent');
  assert.equal(out.archived.resources, undefined, 'nothing to keep aside with today\'s catalogue');
});

test('T-M3a a meaningful schema-3 state: every schema-3 key identical, only schema and units differ (I1, I2, I3)', () => {
  const s3 = fixture('schema3-full.json'); assert.equal(s3.schema, 3); assert.equal(s3.units, undefined);
  assert.ok(Object.keys(s3.comps).length > 40 && Object.keys(s3.projects).length && s3.sessions.length && Object.keys(s3.challenges).length && Object.keys(s3.archived).length > 2);
  const out = S.sanitize(s3, cur);
  sameKeys(out, s3);
  assert.equal(json(out.archived), json(s3.archived), 'archived competencies, projects, sessions and challenge archives');
  assert.equal(json(out.resources), json(s3.resources));
  assert.equal(json(Object.keys(out)), json(Object.keys({ ...s3, schema: 4, units: {} }).sort((a, b) => Object.keys(out).indexOf(a) - Object.keys(out).indexOf(b))), 'no other key appears');
  assert.deepEqual(S.sanitize(out, cur), out);
  const ticks = Object.keys(s3.resources).length;
  assert.equal(Object.keys(out.resources).length + Object.keys(out.archived.resources || {}).length, ticks, 'I3 no silent loss');
});

test('T-M3b-1 the pre-Batch-2 catalogue, every resource ticked: all 558 stay live, nothing archived, only schema and units differ', () => {
  const s3 = fixture('schema3-all-ticked.json');
  assert.equal(Object.keys(s3.resources).length, 558); assert.equal(full.resources.length, 558);
  const out = S.sanitize(s3, full);
  assert.equal(Object.keys(out.resources).length, 558);
  assert.equal(out.archived.resources, undefined);
  sameKeys(out, s3, [...SCHEMA3_KEYS, 'resources']);
  assert.equal(json(out.archived), json(s3.archived));
  const diff = Object.keys(out).filter((k) => json(out[k]) !== json(s3[k]));
  assert.deepEqual(diff.sort(), ['schema', 'units']);
});

test('T-M3b-2 the real Batch 2 catalogue against a pre-Batch-2 file: the 17 retired ids move to archived.resources, the rest stay live, and nothing else changes (I2 with its one exception)', () => {
  const s3 = fixture('schema3-all-ticked.json');
  const out = S.sanitize(s3, reduced);
  assert.equal(Object.keys(out.resources).length, 558 - absent.length);
  assert.deepEqual(Object.keys(out.archived.resources).sort(), [...absent].sort(), 'archived ids equal the absent ids');
  assert.ok(Object.values(out.archived.resources).every((v) => v === true));
  assert.ok(absent.every((id) => !(id in out.resources)), 'no id in both places');
  sameKeys(out, s3, SCHEMA3_KEYS);
  const { resources: ar, ...archivedRest } = out.archived; const { resources: _gone, ...was } = s3.archived;
  assert.equal(json(archivedRest), json(was), 'every other archive is untouched');
  const expectedLive = Object.fromEntries(Object.entries(s3.resources).filter(([id]) => !absent.includes(id)));
  assert.equal(json(out.resources), json(expectedLive), 'live ticks are the original ticks minus exactly the relocated ones');
  assert.equal(Object.keys(out.resources).length + Object.keys(ar).length, Object.keys(s3.resources).length, 'I3');
  assert.deepEqual(S.sanitize(out, reduced), out, 'I1');
  // today\'s behaviour, for the record: the same load against the reduced catalogue would have dropped those ticks
  assert.ok(ar && Object.keys(ar).length === absent.length);
});

test('T-RESTORE a removed resource that returns to the catalogue gets its tick back once, and the archive empties (I6)', () => {
  const s3 = fixture('schema3-all-ticked.json');
  const away = S.sanitize(s3, reduced);
  const back = S.sanitize(away, full);
  assert.deepEqual(back.resources, s3.resources, 'every tick is back');
  assert.equal(back.archived.resources, undefined, 'the archive entry is gone, not duplicated');
  assert.equal(Object.keys(back.resources).length, 558);
  assert.deepEqual(S.sanitize(back, full), back);
  // and through a JSON round trip, as an export and import would do
  assert.deepEqual(S.sanitize(JSON.parse(json(away)), full).resources, s3.resources);
});

test('T-COLLISION an id in both resources and archived.resources ends up in one place, chosen by the catalogue (I7)', () => {
  const present = cur.resources[0].id, gone = absent[0];
  const raw = { ...fixture('schema3-full.json'), schema: 4, resources: { [present]: true, [gone]: true }, archived: { ...fixture('schema3-full.json').archived, resources: { [present]: true, [gone]: true } } };
  const out = S.sanitize(raw, reduced);
  assert.deepEqual(Object.keys(out.resources), [present], 'the catalogue-present id is live only');
  assert.deepEqual(Object.keys(out.archived.resources), [gone], 'the catalogue-absent id is archived only');
  assert.ok(!Object.keys(out.resources).some((k) => k in out.archived.resources));
  assert.deepEqual(S.sanitize(out, reduced), out, 'a second sanitize changes nothing');
  const live = S.sanitize(raw, full);
  assert.deepEqual(Object.keys(live.resources).sort(), [gone, present].sort(), 'with both ids in the catalogue both are live');
  assert.equal(live.archived.resources, undefined);
});

test('T-ARCH-ISOLATE an archived tick counts for nothing: not for another resource, a section unit or a competency', () => {
  const raw = { ...fixture('schema3-full.json'), resources: {} };
  raw.archived = { ...raw.archived, resources: { [absent[0]]: true } };
  const out = S.sanitize(raw, reduced);
  assert.deepEqual(out.resources, {}); assert.deepEqual(out.units, {});
  assert.deepEqual(Object.keys(out.archived.resources), [absent[0]]);
  assert.equal(M.unitDone(out, absent[0]), false); assert.equal(M.unitDone(out, `${absent[0]}#a`), false);
  assert.equal(json(out.comps), json(S.sanitize({ ...raw, archived: { ...raw.archived, resources: {} } }, reduced).comps), 'competencies are the same with and without the archive');
});

test('T-M3c ticks on resources that later become sectioned stay whole-resource ticks; units stays empty (I5)', () => {
  const s3 = fixture('schema3-sectionable.json');
  assert.deepEqual(Object.keys(s3.resources).sort(), ['3b1b-probability-lessons', 'artificial-analysis']);
  const out = S.sanitize(s3, cur);
  assert.deepEqual(Object.keys(out.resources).sort(), ['3b1b-probability-lessons', 'artificial-analysis']);
  assert.deepEqual(out.units, {});
  for (const id of Object.keys(out.resources)) assert.equal(M.unitDone(out, `${id}#intro`), false);
});

test('T-M4 export, inspectBackup, sanitize: equal to the source apart from exported; a second pass is identical', () => {
  const s4 = fixture('schema4-full.json');
  assert.equal(s4.schema, 4); assert.deepEqual(s4.units, { 'seeing-theory#probability-distributions': true }); assert.deepEqual(s4.archived.resources, { 'retired-example-resource': true });
  const exported = { ...s4, exported: '2026-12-15T10:00:00.000Z' };
  const first = S.inspectBackup(JSON.parse(json(exported)), cur).next;
  assert.equal(json(first), json(s4));
  const second = S.inspectBackup(JSON.parse(json(first)), cur).next;
  assert.equal(json(second), json(first));
  assert.deepEqual(first.units, s4.units, 'unit ticks survive'); assert.deepEqual(first.archived.resources, s4.archived.resources, 'archived ticks survive');
});

test('T-REP migrating three times gives the same output each time', () => {
  for (const f of ['schema2-full.json', 'schema3-full.json', 'schema3-all-ticked.json']) {
    const a = S.sanitize(fixture(f), reduced), b = S.sanitize(a, reduced), c = S.sanitize(JSON.parse(json(b)), reduced);
    assert.equal(json(b), json(a), f); assert.equal(json(c), json(a), f);
  }
});

test('T-UPD migration never touches the updated stamp, so sync sees no phantom change', () => {
  const s3 = fixture('schema3-full.json');
  assert.ok(s3.updated);
  const out = S.sanitize(s3, cur);
  assert.equal(out.updated, s3.updated);
  assert.equal(syncDecision({ local: out.updated, remote: s3.updated, synced: s3.updated }), 'none');
});

test('MIG-UNITS malformed unit keys and non-true values are dropped; well-formed unknown units are kept; ids cannot pollute the prototype', () => {
  const raw = { ...fixture('schema3-full.json'), units: { 'ok#one': true, ok2: true, 'Bad#X': true, 'x#y#z': true, wrong: 'yes', gone: false, '__proto__': true, constructor: true } };
  const out = S.sanitize(raw, cur);
  assert.deepEqual(Object.keys(out.units).sort(), ['ok#one', 'ok2']);
  assert.equal(({}).polluted, undefined);
});

test('MIG-JUNK only well-formed resource ids are kept aside, so an imported file cannot fill the browser\'s storage', () => {
  const junk = { ['x'.repeat(200)]: true, 'Not Valid': true, 'has#hash': true, fine: true, no: false };
  const out = S.sanitize({ ...fixture('schema3-full.json'), resources: junk }, cur);
  assert.deepEqual(out.archived.resources, { fine: true });
  const many = Object.fromEntries(Array.from({ length: 6000 }, (_, i) => [`r-${i}`, true]));
  assert.equal(Object.keys(S.sanitize({ ...fixture('schema3-full.json'), resources: many }, cur).archived.resources).length, 5000);
});

test('MIG-NOTE the import summary does not count archived.resources as a kept-aside competency', () => {
  const s4 = fixture('schema4-full.json');
  const { summary } = S.inspectBackup(JSON.parse(json({ ...s4, exported: 'x' })), cur);
  assert.ok(!summary.notes.some((n) => /competenc/.test(n) && /kept aside/.test(n) && /resource/.test(n)));
});

test('MIG-NOTE-2 every resource tick sanitize discards from either map is reported once; one kept in either place is not', () => {
  const ignored = (raw) => { const n = S.inspectBackup(raw, cur).summary.notes.find((x) => /resource or topic ticks? that/.test(x)); return n ? Number(n.split(' ')[0]) : 0; };
  const base = { ...fixture('schema3-full.json'), resources: {}, topics: {}, archived: {} };
  assert.equal(ignored(base), 0, 'the fixture alone reports nothing');
  assert.equal(ignored({ ...base, archived: { resources: { 'Not Valid': true } } }), 1, 'an invalid id inside archived.resources');
  const full = Object.fromEntries(Array.from({ length: 5000 }, (_, i) => [`r-${i}`, true]));
  assert.equal(ignored({ ...base, resources: full, archived: { resources: { 'r-extra': true } } }), 1, 'a valid archived tick past the combined 5000 cap');
  const live = cur.resources[0].id;
  const both = { ...base, resources: { [live]: true, 'gone-res': true }, archived: { resources: { [live]: true, 'gone-res': true } } };
  const { next } = S.inspectBackup(both, cur);
  assert.deepEqual([next.resources[live], next.archived.resources['gone-res'], next.archived.resources[live]], [true, true, undefined]);
  assert.equal(ignored(both), 0, 'an id in both maps is kept once and never reported as discarded');
});
