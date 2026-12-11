// The Projects tab shows every practical item (12 Dec 2026): the five major projects, the two mini-projects and the six
// practice challenges, on the transit line, on the board and in the header, all from one view model (practicalItems).
// The owner's amendment of D5 (challenges now appear in Projects) and D6 (P1-P5 keep order, phase and branch topology,
// not absolute x). Box arithmetic stands in for the browser: the line's text boxes come from the same constants the CSS uses.
// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const P = await import('../src/roadmap/projectsLayout.js');
const S = await import('../src/roadmap/store.js');

const content = (f) => JSON.parse(fs.readFileSync(new URL(`../src/content/roadmap/${f}`, import.meta.url), 'utf8'));
const baseline = JSON.parse(fs.readFileSync(new URL('./fixtures/projects-layout-baseline.json', import.meta.url), 'utf8'));
const real = content('practice.json');
const build = (live) => {
  const practice = { ...real, live };
  const full = mergeLadder(content('curriculum.json'), content('ladder.json'), content('overrides.json'), practice).curriculum;
  return { practice, learner: learnerCurriculum(full, practice), idx: L.indexCurriculum(learnerCurriculum(full, practice)) };
};
const on = build(true);
const off = build(false);
const T0 = Date.parse('2026-12-10T10:00:00.000Z');
const iso = (m) => new Date(T0 + m * 60000).toISOString();
const empty = () => ({ projects: {}, comps: {}, challenges: {}, prefs: {} });
const model = (b, progress = empty()) => {
  const views = L.projectViews(b.idx, progress);
  const items = L.practicalItems(b.idx, progress, views);
  const chs = items.filter((it) => it.kind === 'challenge');
  return { views, items, chs, out: P.layout(views, b.idx.phases, L.projectDependencies(b.idx), chs), summary: L.projectSummary(views, chs) };
};
const M = model(on);
const MO = model(off);
const ALL = ['P1', 'P2', 'P3', 'P4', 'P5', 'M1', 'M3', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6'];
const posOf = (m, id) => m.out.at[id] || m.out.halts[id] || m.out.challenges[id];
const att = (o = {}) => ({ id: 'a1', startedAt: iso(0), editedAt: iso(30), submittedAt: iso(30), answer: 'A', scores: {}, afterReveal: false, ...o });
const withAttempts = (id, attempts) => ({ ...empty(), challenges: { [id]: { attempts } } });
const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;

test('TL-01 all 13 items (5 major, 2 mini, 6 challenges) appear exactly once on the line, and on the board', () => {
  assert.deepEqual(M.items.map((i) => i.id).sort(), [...ALL].sort());
  const kinds = (k) => M.items.filter((i) => i.kind === k).length;
  assert.deepEqual([kinds('major'), kinds('mini'), kinds('challenge')], [5, 2, 6]);
  // The line: one position for every item, and none for anything else.
  const placed = [...Object.keys(M.out.at), ...Object.keys(M.out.halts), ...Object.keys(M.out.challenges)];
  assert.deepEqual(placed.sort(), [...ALL].sort());
  // The board: four columns hold every project and mini once; the challenge section holds every challenge once.
  const inColumns = L.PROJECT_COLUMNS.flatMap((c) => M.views.filter((v) => v.column === c).map((v) => v.id));
  assert.deepEqual(inColumns.sort(), ['M1', 'M3', 'P1', 'P2', 'P3', 'P4', 'P5']);
  assert.deepEqual(M.chs.map((c) => c.id), ['CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6']);
});

test('TL-02 every item is in its phase; a challenge phase is the explicit phase in practice.json', () => {
  for (const c of real.challenges) assert.equal(M.items.find((i) => i.id === c.id).phase, c.phase, c.id);
  for (const m of real.miniProjects) assert.equal(M.items.find((i) => i.id === m.id).phase, m.phase, m.id);
  for (const v of M.views) assert.equal(M.items.find((i) => i.id === v.id).phase, v.phase);
  // On the line each item sits after its own phase's stop and before the next phase's stop.
  const stops = M.out.stops;
  for (const it of M.items) {
    const i = stops.findIndex((s) => s.phase.id === it.phase);
    const p = posOf(M, it.id);
    assert.ok(p.x > stops[i].x, `${it.id} is after the stop of phase ${it.phase}`);
    if (i + 1 < stops.length) assert.ok(p.x < stops[i + 1].x, `${it.id} is before the stop of phase ${it.phase + 1}`);
  }
  // The phase is never inferred: a copy of CH1 moved to phase 4 in practice.json lands in phase 4.
  const moved = build(true);
  moved.idx = L.indexCurriculum({ ...moved.learner, challenges: moved.learner.challenges.map((c) => (c.id === 'CH1' ? { ...c, phase: 4 } : c)) });
  assert.equal(model(moved).items.find((i) => i.id === 'CH1').phase, 4);
});

test('TL-03 (amended D6) P1-P5 keep relative order, phase membership and branch topology', () => {
  const ids = ['P1', 'P2', 'P3', 'P4', 'P5'];
  const o = M.out;
  const key = (a, id) => [a[id].x, a[id].y];
  const order = (a) => [...ids].sort((p, q) => key(a, p)[0] - key(a, q)[0] || key(a, p)[1] - key(a, q)[1]);
  assert.deepEqual(order(o.at), order(baseline.at));
  assert.deepEqual(ids.map((id) => M.views.find((v) => v.id === id).phase), ids.map((id) => MO.views.find((v) => v.id === id).phase));
  assert.deepEqual(ids.map((id) => o.at[id].y), ids.map((id) => baseline.at[id].y));
  assert.deepEqual(ids.map((id) => o.at[id].branch), ids.map((id) => baseline.at[id].branch));
  assert.equal(o.at.P4.x, o.at.P3.x, 'the branch station sits under P3');
  assert.deepEqual(o.branches.map((b) => b.id), ['P4']);
  assert.equal(o.branches[0].sx, o.at.P2.x + P.ST.w / 2, 'the branch leaves after P2');
  assert.ok(o.branches[0].d.endsWith(`${o.at.P5.x - 70} ${P.Y}`), 'and rejoins before P5');
  // Each project is still in its own phase column: between its phase stop and the next stop.
  for (const id of ids) {
    const ph = M.views.find((v) => v.id === id).phase;
    const i = o.stops.findIndex((s) => s.phase.id === ph);
    assert.ok(o.at[id].x > o.stops[i].x && (i + 1 === o.stops.length || o.at[id].x < o.stops[i + 1].x));
  }
});

test('TL-04 the track, the phase stops, the halts, "You are here" and the key are all still present', () => {
  const src = fs.readFileSync(new URL('../src/roadmap/ProjectsLine.jsx', import.meta.url), 'utf8');
  for (const needle of ['s.trackDone', 's.track', 's.stopDone', 'Phase {st.phase.id}', 'You are here', 's.halt', 'function Key', 'Mini-project halt', 'Practice challenge', 'scrollBtn', 'fadeL', 'role="tooltip"']) assert.ok(src.includes(needle), needle);
  assert.equal(M.out.stops.length, on.idx.phases.length);
  assert.equal(Object.keys(M.out.halts).length, 2);
  assert.equal(M.views.filter((v) => v.isNext).length, 1);
  assert.equal(M.views.find((v) => v.isNext).id, 'P1');
  // Station and halt sizes are unchanged: stations 64 by 46, halts 26 px rounded squares, a challenge a 24 px square turned 45 degrees.
  assert.deepEqual([P.ST.w, P.ST.h, P.HALT, P.DIA], [64, 46, 26, 24]);
});

// Every box the line draws, with a name. Captions and bodies of stations, halts and challenges, phase labels, "no project"
// notes, stops and (every station gets one, shown or not) the "You are here" bubble; plus points along the branch track.
function boxes(m) {
  const o = m.out;
  const out = [];
  for (const [id, p] of Object.entries(o.at)) out.push([`${id} station`, P.stationBox(p)], [`${id} label`, P.stationLabelBox(p)], [`${id} here`, P.hereBox(p)]);
  for (const [id, h] of Object.entries(o.halts)) { const c = P.haltCaptionBoxes(h); out.push([`${id} halt`, P.haltBox(h)], [`${id} name`, c.name], [`${id} note`, c.note]); }
  for (const [id, c] of Object.entries(o.challenges)) { const b = P.challengeCaptionBoxes(c); out.push([`${id} marker`, P.challengeBox(c)], [`${id} name`, b.name], [`${id} note`, b.note]); }
  for (const st of o.stops) {
    out.push([`stop ${st.phase.id}`, P.stopBox(st)], [`phase ${st.phase.id} label`, P.phaseLabelBox(st)]);
    if (!m.items.some((i) => i.phase === st.phase.id && i.kind !== 'challenge')) out.push([`phase ${st.phase.id} no project`, P.noProjectBox(st)]);
  }
  return out;
}
const familyOf = (name) => name.split(' ')[0];

test('TL-06 no marker, caption, phase label, "You are here" or branch overlaps another', () => {
  const list = boxes(M);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const [na, a] = list[i];
      const [nb, b] = list[j];
      // A marker's own caption belongs to it; a stop and its own phase label belong together too.
      if (familyOf(na) === familyOf(nb) && familyOf(na) !== 'stop' && familyOf(na) !== 'phase') continue;
      if (na.startsWith('stop ') && nb.startsWith(`phase ${na.split(' ')[1]} `)) continue;
      // The bubble and a station label belong to their own station; "You are here" shows on one station only, but all are kept clear.
      assert.ok(!hit(a, b), `${na} meets ${nb}`);
    }
  }
  // The branch track (the leaving and rejoining curves) stays clear of every halt, challenge and caption on the main line.
  // The stations' own 180 px label boxes are left out: they were already crossed by the curve's box before this change
  // (the text itself is much narrower), and the stations are where the curves join.
  for (const b of M.out.branches) {
    const pts = P.branchBoxes(b);
    for (const [name, box] of list) {
      if (!/ (halt|marker|name|note)$/.test(name) || name.startsWith(`${b.id} `)) continue;
      for (const q of pts) assert.ok(!hit(q, box), `the branch meets ${name}`);
    }
  }
});

test('TL-07 phases are only as wide as they need to be, and nothing is clipped', () => {
  const o = M.out;
  for (const [name, b] of boxes(M)) assert.ok(b.x0 >= 0 && b.x1 <= o.width, `${name} lies inside the ${o.width} px line`);
  for (const [name, b] of boxes(M)) assert.ok(b.y0 >= 0 && b.y1 <= o.height, `${name} lies inside the ${o.height} px height`);
  // With nothing but majors a phase is as it was: the original 1410 px. Halts and challenges widen only the phases that hold them.
  assert.equal(MO.out.width, baseline.width);
  const widths = o.stops.map((s, i) => (i + 1 < o.stops.length ? o.stops[i + 1].x - s.x : null)).filter((w) => w !== null);
  const was = baseline.stops.map((s, i) => (i + 1 < baseline.stops.length ? baseline.stops[i + 1].x - s.x : null)).filter((w) => w !== null);
  const holds = (ph) => M.items.filter((i) => i.phase === ph && (i.kind === 'challenge' || i.kind === 'mini')).length;
  o.stops.slice(0, -1).forEach((s, i) => {
    if (!holds(s.phase.id)) assert.equal(widths[i], was[i], `phase ${s.phase.id} holds no halt or challenge, so it keeps its width`);
    else assert.ok(widths[i] >= was[i], `phase ${s.phase.id} grew`);
  });
  // Phase 1 has no project and no challenge: it is not widened. Two adjacent markers are never wider apart than they need.
  assert.equal(widths[0], 170);
  const row = [...M.out.stops.length ? Object.values({ ...o.halts, ...o.challenges }) : []].sort((a, b) => a.x - b.x);
  for (let i = 1; i < row.length; i++) assert.ok(row[i].x - row[i - 1].x < 400);
  assert.ok(o.width < 2000);
});

test('TL-10 the zoom clamps on restore, steps by ten and defaults to Fit', () => {
  assert.deepEqual([P.ZOOM.min, P.ZOOM.max], [50, 200]);
  assert.equal(P.clampZoom(10), 50);
  assert.equal(P.clampZoom(999), 200);
  assert.equal(P.clampZoom(87.6), 88);
  assert.equal(P.restoreZoom(120), 120);
  assert.equal(P.restoreZoom(5), 50);
  assert.equal(P.restoreZoom(5000), 200);
  for (const bad of [undefined, null, NaN, Infinity, '120', {}, [], true]) assert.equal(P.restoreZoom(bad), null, String(bad));
  assert.equal(P.stepZoom(100, 1), 110);
  assert.equal(P.stepZoom(200, 1), 200);
  assert.equal(P.stepZoom(50, -1), 50);
  assert.equal(P.stepZoom(83, 1), 90);
  // Fit: never above 100, never below the readable floor, and 100 until the width is known.
  assert.equal(P.fitZoom(5000, 1778), 100);
  assert.equal(P.fitZoom(1778, 1778), 100);
  assert.equal(P.fitZoom(889, 1778), P.ZOOM.fitMin);
  assert.equal(P.fitZoom(1400, 1778), 78);
  assert.equal(P.fitZoom(0, 1778), 100);
  // Restore through the store: a stored zoom comes back clamped; nothing stored means Fit (the key is absent).
  assert.equal(S.sanitize({ schema: 2, prefs: { projZoom: 9999 } }, on.learner).prefs.projZoom, 200);
  assert.equal(S.sanitize({ schema: 2, prefs: { projZoom: 'wide' } }, on.learner).prefs.projZoom, undefined);
  assert.equal(S.sanitize(null, on.learner).prefs.projZoom, undefined);
});

test('TL-11 the keyboard order visits every item once, in the order a learner meets them', () => {
  assert.deepEqual(M.items.map((i) => i.order), M.items.map((_, i) => i));
  assert.equal(new Set(M.items.map((i) => i.id)).size, 13);
  assert.deepEqual(M.items.map((i) => i.id), ['M1', 'P1', 'CH1', 'CH2', 'P2', 'CH3', 'P3', 'P4', 'CH4', 'M3', 'CH5', 'CH6', 'P5']);
  // It agrees with the line: left to right, the branch station directly after the main-line station it sits under.
  const xs = M.items.map((i) => posOf(M, i.id));
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i].x >= xs[i - 1].x, `${M.items[i].id} is not left of ${M.items[i - 1].id}`);
  // The line's handler walks exactly this list.
  const src = fs.readFileSync(new URL('../src/roadmap/ProjectsLine.jsx', import.meta.url), 'utf8');
  assert.ok(src.includes('const order = items.map((it) => it.id)'));
  assert.ok(src.includes('data-station={it.id}') && src.includes('data-station={v.id}'));
});

test('TL-12 a project opens the project detail; a challenge opens ?h=<id>', () => {
  for (const it of M.items) {
    if (it.kind === 'challenge') assert.deepEqual(it.destination, { kind: 'h', id: it.id });
    else assert.deepEqual(it.destination, { kind: 'p', id: it.id });
  }
  // openItem('h', id) is the existing drawer route (RoadmapRoute reads ?h=), and every challenge id is a valid one.
  const route = fs.readFileSync(new URL('../src/roadmap/RoadmapRoute.jsx', import.meta.url), 'utf8');
  assert.ok(route.includes("q.get('h') ? { kind: 'h'"));
  for (const c of M.chs) assert.ok(on.idx.chById.has(c.destination.id));
  for (const f of ['ProjectsLine.jsx', 'ProjectsBoard.jsx']) assert.ok(fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8').includes('it.destination.kind, it.destination.id'), f);
});

test('TL-13 challenge states: not started, draft, submitted, submitted plus a draft, best after not met; never a lock', () => {
  const state = (m, id) => m.items.find((i) => i.id === id);
  // Fresh: nothing met yet, so every challenge is "later" (a dashed marker); never locked.
  assert.ok(M.chs.every((c) => c.state === 'later'));
  assert.ok(M.chs.every((c) => !('locked' in c) && c.state !== 'locked'));
  assert.equal(L.challengeNote(state(M, 'CH3')), 'after EV-04');
  assert.ok(L.challengeNote(state(M, 'CH1')).length <= 14);
  // Best after met: not started, neutral.
  const metProg = { ...empty(), comps: Object.fromEntries(on.idx.competencies.map((c) => [c.id, { status: 'validated' }])), projects: { P4: { status: 'validated' } } };
  const met = model(on, metProg);
  const ch1 = (m) => state(m, 'CH1');
  assert.equal(ch1(met).state, 'new');
  assert.equal(L.challengeStatus(ch1(met)), 'Not started');
  assert.equal(L.challengeNote(ch1(met)), 'not started');
  // A draft open: the active style; status "In progress".
  const draft = model(on, withAttempts('CH1', [att({ submittedAt: undefined })]));
  assert.equal(ch1(draft).state, 'draft');
  assert.equal(L.challengeStatus(ch1(draft)), 'In progress');
  assert.equal(L.challengeNote(ch1(draft)), 'draft open');
  // Submitted, with a best total from the scored attempts.
  const sc = { findings: 40, prioritisation: 30, reasoning: 10, unknowns: 5 };
  const sub = model(on, withAttempts('CH1', [att({ id: 'a1', scores: sc, scoredAt: iso(40) }), att({ id: 'a2', startedAt: iso(60), submittedAt: iso(90), scores: { findings: 20 }, scoredAt: iso(95) })]));
  assert.equal(ch1(sub).state, 'submitted');
  assert.equal(ch1(sub).best, 85);
  assert.equal(L.challengeStatus(ch1(sub)), 'Submitted · 2 attempts · best 85/100');
  assert.equal(L.challengeNote(ch1(sub)), 'submitted · 2');
  // Submitted, then a new draft: the draft style, and both facts are kept.
  const both = model(on, withAttempts('CH1', [att({ scores: sc, scoredAt: iso(40) }), att({ id: 'a2', startedAt: iso(60), submittedAt: undefined })]));
  assert.equal(ch1(both).state, 'draft');
  assert.equal(ch1(both).submitted, 1);
  assert.equal(ch1(both).draft, true);
  assert.equal(L.challengeStatus(ch1(both)), 'Submitted · 1 attempt · best 85/100');
  assert.ok(L.challengePreview(ch1(both)).join('\n').includes('Draft in progress'));
  // Submitted but unscored: no best is invented.
  assert.equal(L.challengeStatus(ch1(model(on, withAttempts('CH1', [att()])))), 'Submitted · 1 attempt');
  // A challenge with an open draft shows as a draft even when its best-after is not met.
  assert.equal(ch1(draft).bestAfterMet, false);
  // Challenges never change what the majors do.
  assert.deepEqual(draft.views.map((v) => v.state), M.views.map((v) => v.state));
  // The CSS and the source have no lock for a challenge.
  const src = fs.readFileSync(new URL('../src/roadmap/ProjectsLine.jsx', import.meta.url), 'utf8');
  assert.ok(!/ch_locked|CHALLENGE_GLYPH[^;]*locked/.test(src));
});

test('TL-14 with the release switch off there are no challenge markers, cards or summary, and the line equals the baseline', () => {
  assert.deepEqual(MO.items.map((i) => i.id), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.deepEqual(MO.out.halts, {});
  assert.deepEqual(MO.out.challenges, {});
  assert.deepEqual(MO.out.at, baseline.at);
  assert.deepEqual(MO.out.branches, baseline.branches);
  assert.equal(MO.out.width, baseline.width);
  assert.deepEqual(MO.out.stops.map((s) => ({ phase: s.phase.id, x: s.x })), baseline.stops);
  assert.equal(MO.summary, '0 of 5 count · 5 locked');
  assert.equal(L.projectSummary(MO.views), '0 of 5 count · 5 locked');
});

test('TL-15 no reference findings, rubric guidance or REF-MARKER in the view model, previews, captions or board cards', () => {
  const dir = new URL('../src/content/roadmap/challenges/', import.meta.url);
  const secrets = [];
  for (const c of real.challenges) {
    const ref = JSON.parse(fs.readFileSync(new URL(c.reference, dir), 'utf8'));
    secrets.push(ref.marker, ...ref.findings.map((f) => f.slice(0, 60)));
    for (const r of ref.rubric || []) if (r.guidance) secrets.push(r.guidance.slice(0, 60));
    secrets.push(c.brief.slice(0, 60));
  }
  const states = [empty(), withAttempts('CH1', [att({ scores: { findings: 40 }, scoredAt: iso(40) }), att({ id: 'a2', startedAt: iso(60), submittedAt: undefined })])];
  for (const progress of states) {
    const m = model(on, progress);
    const strings = [JSON.stringify(m.items.map(({ v, ...it }) => it)), m.summary];
    for (const it of m.chs) strings.push(L.challengeNote(it), L.challengeStatus(it), ...L.challengePreview(it), it.short, it.title);
    for (const text of strings) {
      assert.doesNotMatch(text, /REF-MARKER/);
      for (const sct of secrets) assert.ok(!text.includes(sct), `leaks ${sct.slice(0, 30)}`);
    }
    // The item holds only its own fields: no brief, rubric, materials, reference or objective.
    for (const it of m.chs) for (const k of ['brief', 'rubric', 'materials', 'reference', 'objective', 'findings', 'guidance']) assert.ok(!(k in it), k);
  }
  // The line and the board read these fields only.
  const src = ['ProjectsLine.jsx', 'ProjectsBoard.jsx'].map((f) => fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8')).join('\n');
  assert.doesNotMatch(src, /\.reference|\.rubric|\.brief|REF-MARKER|\.materials/);
});

test('PT-09 only the five majors count: challenges and mini-projects never change what counts', () => {
  const sc = { findings: 40, prioritisation: 30, reasoning: 20, unknowns: 10 };
  const done = model(on, withAttempts('CH1', [att({ scores: sc, scoredAt: iso(40) })]));
  assert.deepEqual(done.views.map((v) => [v.id, v.state]), M.views.map((v) => [v.id, v.state]));
  assert.ok(done.summary.startsWith('0 of 5 count · 5 locked'));
  assert.equal(L.nextProject(on.idx, withAttempts('CH1', [att()])).id, 'P1');
  assert.equal(done.views.filter((v) => v.state === 'counts').length, 0);
});

test('TL-16 the header counts challenges and distinct submitted challenges', () => {
  assert.equal(M.summary, '0 of 5 count · 5 locked · 2 mini-projects · 6 challenges (0 submitted)');
  // Three attempts at one challenge are one submitted challenge.
  const three = model(on, withAttempts('CH2', [att({ id: 'a1' }), att({ id: 'a2', startedAt: iso(60), submittedAt: iso(80) }), att({ id: 'a3', startedAt: iso(100), submittedAt: iso(120) })]));
  assert.ok(three.summary.endsWith('6 challenges (1 submitted)'), three.summary);
  const two = model(on, { ...empty(), challenges: { CH2: { attempts: [att()] }, CH5: { attempts: [att({ id: 'b1' })] }, CH6: { attempts: [att({ id: 'c1', submittedAt: undefined })] } } });
  assert.ok(two.summary.endsWith('6 challenges (2 submitted)'), two.summary);   // an open draft alone is not a submission
  assert.equal(L.projectSummary(M.views, [M.chs[0]]), '0 of 5 count · 5 locked · 2 mini-projects · 1 challenge (0 submitted)');
});

test('TL-C completeness: the learner curriculum, the view model, the line and the board hold the same items, no more, no fewer', () => {
  const fromCurriculum = [...on.learner.projects.map((p) => p.id), ...on.learner.challenges.map((c) => c.id)].sort();
  const fromModel = M.items.map((i) => i.id).sort();
  const fromLine = [...Object.keys(M.out.at), ...Object.keys(M.out.halts), ...Object.keys(M.out.challenges)].sort();
  const fromBoard = [...L.PROJECT_COLUMNS.flatMap((c) => M.views.filter((v) => v.column === c).map((v) => v.id)), ...M.chs.map((c) => c.id)].sort();
  assert.deepEqual(fromModel, fromCurriculum);
  assert.deepEqual(fromLine, fromCurriculum);
  assert.deepEqual(fromBoard, fromCurriculum);
  assert.equal(new Set(fromLine).size, fromLine.length);
  // Off: the learner curriculum has only the five majors.
  assert.deepEqual([...off.learner.projects.map((p) => p.id), ...off.learner.challenges.map((c) => c.id)].sort(), ['P1', 'P2', 'P3', 'P4', 'P5']);
  assert.deepEqual(MO.items.map((i) => i.id).sort(), ['P1', 'P2', 'P3', 'P4', 'P5']);
  // Every challenge caption is at most 14 characters.
  for (const c of M.chs) assert.ok(c.short.length > 0 && c.short.length <= 14, `${c.id} "${c.short}"`);
  assert.ok(L.challengeShort({ id: 'CHX', title: 'A very long title that has many words' }).length <= 14);
});

test('TL-17 with each station next, its "You are here" bubble clears every other box (P4 below its label, off P3\'s label)', () => {
  const chain = (upto) => ({
    ...empty(),
    comps: Object.fromEntries(on.idx.competencies.map((c) => [c.id, { status: 'validated' }])),
    projects: Object.fromEntries(['P1', 'P2', 'P3', 'P4', 'P5'].slice(0, upto).map((id) => [id, { status: 'delivered' }])),
  });
  ['P1', 'P2', 'P3', 'P4', 'P5'].forEach((id, i) => {
    const progress = chain(i);
    assert.equal(L.nextProject(on.idx, progress).id, id);
    const m = model(on, progress);
    assert.equal(m.views.find((v) => v.isNext).id, id);
    const here = P.hereBox(m.out.at[id]);
    for (const [name, box] of boxes(m)) {
      if (name.endsWith(' here')) continue;   // only the next station's bubble is shown
      assert.ok(!hit(here, box), `${id}'s bubble meets ${name}`);
    }
    for (const q of m.out.branches.flatMap((b) => P.branchBoxes(b))) assert.ok(!hit(here, q), `${id}'s bubble meets the branch`);
    assert.ok(here.y1 <= m.out.height && here.x0 >= 0 && here.x1 <= m.out.width, `${id}'s bubble is inside the line`);
  });
  // P4 next: the bubble is beside the station on the branch row, at least 4 px clear of the station and of the real
  // (two-line: state, then "branch from P2") label, whose height comes from the CSS metrics.
  const p4 = M.out.at.P4;
  const bub = P.hereBox(p4);
  const lab = P.stationLabelBox(p4);
  assert.equal(lab.y1 - lab.y0, P.LABEL.name + 2 * (P.LABEL.gap + P.LABEL.line));
  assert.ok(bub.x0 >= P.stationBox(p4).x1 + 4, 'right of the station');
  assert.ok(bub.y0 >= lab.y1 + 4 || bub.y1 <= lab.y0 - 4 || bub.x0 >= lab.x1 + 4 || bub.x1 <= lab.x0 - 4, 'clear of the label by 4 px');
  assert.ok(bub.y1 <= P.stationBox(p4).y1 && bub.y0 >= P.stationBox(p4).y0, 'on the branch row');
  // The longest P4 note line fits its label box (about 6.4 px a character at the CSS size), so nothing wraps.
  for (const line of ['ready to start', 'locked', 'in progress · 5/5', 'held · needs GV-08, EV-04 +2', 'branch from P2']) assert.ok(line.length * 6.4 <= P.labelWidth(p4), line);
  assert.equal(P.hereTop(M.out.at.P1), P.Y - P.ST.h / 2 - 34, 'main-line bubbles are where they were');
});
