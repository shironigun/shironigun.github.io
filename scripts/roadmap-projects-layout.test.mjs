// Tests for the Projects transit line's geometry (Plan A, Task 9). Mini-projects are halts on the main line;
// they must not move any P1-P5 station, label, branch or dependency.
// L-2's baseline is scripts/fixtures/projects-layout-baseline.json: the output of the moved-but-unchanged layout
// function (majors only, release switch off), captured before halts were added.
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const { layout, haltCaptionBoxes, stationLabelBox, phaseLabelBox, hereBox, Y, ST, HALT } = await import('../src/roadmap/projectsLayout.js');

const content = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const baseline = JSON.parse(fs.readFileSync(new URL('./fixtures/projects-layout-baseline.json', import.meta.url), 'utf8'));
const real = content('practice.json');
const run = (practice) => {
  const full = mergeLadder(content('curriculum.json'), content('ladder.json'), content('overrides.json'), practice).curriculum;
  const idx = L.indexCurriculum(learnerCurriculum(full, practice));
  const views = L.projectViews(idx, { projects: {}, comps: {} });
  return { idx, views, out: layout(views, idx.phases, L.projectDependencies(idx)) };
};
const off = run({ ...real, live: false });
const on = run({ ...real, live: true });
const stationIds = ['P1', 'P2', 'P3', 'P4', 'P5'];
const pick = (o, ids) => Object.fromEntries(ids.map((id) => [id, o[id]]));

test('L-1 M1 is a halt on the main line and P1 is where it was without M1', () => {
  assert.equal(on.out.at.M1, undefined);
  assert.equal(on.out.halts.M1.y, Y);
  assert.deepEqual(on.out.at.P1, off.out.at.P1);
  assert.equal(on.out.at.P1.x, baseline.at.P1.x);
});

test('L-2 at and branches for P1-P5 deep-equal the baseline captured from the unchanged function', () => {
  for (const o of [off.out, on.out]) {
    assert.deepEqual(pick(o.at, stationIds), baseline.at);
    assert.deepEqual(Object.keys(o.at).sort(), stationIds);
    assert.deepEqual(o.branches, baseline.branches);
    assert.equal(o.width, baseline.width);
    assert.equal(o.height, baseline.height);
    assert.deepEqual(o.stops.map((s) => ({ phase: s.phase.id, x: s.x })), baseline.stops);
  }
});

test('L-3 with the release switch off the layout has no halts and equals the baseline', () => {
  assert.deepEqual(off.out.halts, {});
  assert.deepEqual(off.out.at, baseline.at);
  assert.deepEqual(off.out.branches, baseline.branches);
});

test('L-4 M3 is a halt at the midpoint of phase 5, a phase with no major, so it reads as its own phase', () => {
  assert.equal(on.views.find((v) => v.id === 'M3').phase, 5);
  assert.ok(!on.views.some((v) => v.kind !== 'mini' && v.phase === 5));
  assert.equal(on.out.halts.M3.y, Y);
  assert.equal(on.out.at.M3, undefined);
  const stop5 = on.out.stops.find((s) => s.phase.id === 5);
  const stop6 = on.out.stops.find((s) => s.phase.id === 6);
  assert.equal(on.out.halts.M3.x, (stop5.x + stop6.x) / 2);
  assert.ok(Math.abs(on.out.halts.M3.x - stop5.x) <= Math.abs(on.out.halts.M3.x - stop6.x));
  assert.ok(on.out.halts.M3.x - HALT / 2 > stop5.x + 15 && on.out.halts.M3.x + HALT / 2 < stop6.x - 15);
});

test('L-5 a halt sits after its phase stop, and never within 13 px of a station or on the branch track', () => {
  for (const [id, h] of Object.entries(on.out.halts)) {
    const stop = on.out.stops.find((s) => s.phase.id === on.views.find((v) => v.id === id).phase);
    assert.ok(h.x - HALT / 2 > stop.x + 15, `${id} clears its phase stop`);
    for (const p of Object.values(on.out.at)) assert.ok(Math.abs(p.x - h.x) > 13, `${id} is clear of a station at ${p.x}`);
    for (const p of Object.values(on.out.at)) if (!p.branch) assert.ok(Math.abs(p.x - h.x) >= (ST.w + HALT) / 2, `${id} does not overlap a main station`);
    assert.equal(h.y, Y);
    assert.notEqual(h.y, on.out.at.P4.y);
  }
  assert.deepEqual(Object.keys(on.out.halts).sort(), ['M1', 'M3']);
});

const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test('L-6 no halt caption box meets a station label, a phase label, a "You are here" bubble, another caption or any halt or station', () => {
  const others = [
    ...Object.values(on.out.at).flatMap((p) => [['station label', stationLabelBox(p)], ['here bubble', hereBox(p)], ['station', { x0: p.x - ST.w / 2, x1: p.x + ST.w / 2, y0: p.y - ST.h / 2, y1: p.y + ST.h / 2 }]]),
    ...on.out.stops.map((s) => ['phase label', phaseLabelBox(s)]),
  ];
  const halts = Object.entries(on.out.halts);
  for (const [id, h] of halts) {
    const cap = haltCaptionBoxes(h);
    for (const [kind, box] of [['name', cap.name], ['note', cap.note]]) {
      for (const [what, o] of others) assert.ok(!hit(box, o), `${id} ${kind} meets a ${what}`);
      for (const [oid, oh] of halts) {
        if (oid === id) continue;
        const oc = haltCaptionBoxes(oh);
        for (const ob of [oc.name, oc.note]) assert.ok(!hit(box, ob), `${id} ${kind} meets ${oid}'s caption`);
        assert.ok(!hit(box, { x0: oh.x - HALT / 2, x1: oh.x + HALT / 2, y0: oh.y - HALT / 2, y1: oh.y + HALT / 2 }));
      }
    }
  }
});

test('L-7 the summary counts the five majors only, and mentions mini-projects only when there are some', () => {
  assert.equal(L.projectSummary(off.views), '0 of 5 count · 5 locked');
  const sOn = L.projectSummary(on.views);
  assert.ok(sOn.startsWith('0 of 5 count'), sOn);
  assert.ok(sOn.includes('5 locked') && !sOn.includes('7'), sOn);
  assert.ok(sOn.endsWith(' · 2 mini-projects'), sOn);
});
