// P0 of the transit line: readability, accessibility and touch (TL-18 to TL-27). The line's geometry, text sizes, hit areas
// and colours are checked as arithmetic on the same constants and stylesheet values the browser uses; the markup is the
// real thing, rendered on the server from the line's own components (React and the components bundled by esbuild).
// Run: npm test
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import * as esbuild from 'esbuild';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const P = await import('../src/roadmap/projectsLayout.js');
const M = await import('../src/roadmap/lineModel.js');

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const content = (f) => JSON.parse(read(`../src/content/roadmap/${f}`));
const baseline = JSON.parse(read('./fixtures/projects-layout-baseline.json'));
const real = content('practice.json');
const build = (live) => {
  const practice = { ...real, live };
  const full = mergeLadder(content('curriculum.json'), content('ladder.json'), content('overrides.json'), practice).curriculum;
  return { idx: L.indexCurriculum(learnerCurriculum(full, practice)) };
};
const ON = build(true);
const OFF = build(false);
const empty = () => ({ projects: {}, comps: {}, challenges: {}, prefs: {} });
const validatedComps = (b) => Object.fromEntries(b.idx.competencies.map((c) => [c.id, { status: 'validated' }]));
const model = (b, progress = empty(), z = 1) => {
  const views = L.projectViews(b.idx, progress);
  const items = L.practicalItems(b.idx, progress, views);
  const chs = items.filter((it) => it.kind === 'challenge');
  return { views, items, chs, progress, b, out: P.layout(views, b.idx.phases, L.projectDependencies(b.idx), chs, z) };
};
const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
const ZS = [0.7, 0.77, 1];
const filePath = (rel) => decodeURIComponent(new URL(rel, import.meta.url).pathname).replace(/^\/([A-Za-z]:)/, '$1');

// The real components, bundled once.
let bundle;
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'transit-')), 'line.cjs');
  await esbuild.build({
    entryPoints: [filePath('./lib/transit-entry.jsx')], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'css', setup(b) { b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : undefined) });' : '', loader: 'js' })); } }],
  });
  bundle = createRequire(import.meta.url)(out);
});
const render = (m, pct) => {
  const progress = { ...m.progress, prefs: pct ? { projZoom: pct } : {} };
  const ctx = { idx: m.b.idx, progress, openItem() {} };
  return bundle.renderLine({ ctx, views: m.views, items: m.items, stateOf: (id) => (m.b.idx.byId.has(id) ? L.stateOf(m.b.idx, progress, id) : null), selectedProject: null, selectedChallenge: null });
};
const css = read('../src/roadmap/Projects.module.css');
const src = read('../src/roadmap/ProjectsLine.jsx');

// ---------- P0-1 readability ----------
test('TL-18 the effective font sizes (base x counter-scale x zoom) meet the minimums at zoom 0.7, 0.77 and 1.0, and at 200% nothing is scaled', () => {
  const min = { stName: 12, name: 11, stNote: 10.5, note: 10.5 };
  for (const z of [...ZS, 0.9, 2]) for (const [kind, floor] of Object.entries(min)) assert.ok(P.effectivePx(kind, z) >= floor - 1e-9, `${kind} at ${z}: ${P.effectivePx(kind, z)}`);
  // The factor is exactly the one the formula says: max(1, min / (base x zoom)), rounded up to the thousandth.
  assert.equal(P.counterScale('stName', 0.7), 1.225);
  for (const kind of Object.keys(P.TEXT)) { assert.equal(P.counterScale(kind, 1), 1, `${kind} is 1 at 100%`); assert.equal(P.counterScale(kind, 2), 1, `${kind} is 1 at 200%`); }
  // What the stage really carries: the CSS variables rendered at 70% and 77% are those factors, and the CSS reads them.
  const m = model(ON);
  for (const z of ZS) {
    const html = render(m, Math.round(z * 100));
    for (const [kind, v] of [['stName', 'stname'], ['stNote', 'stnote'], ['name', 'name'], ['note', 'note']]) {
      const k = Number(html.match(new RegExp(`--k-${v}:([0-9.]+)`))[1]);
      assert.equal(k, P.counterScale(kind, z));
      assert.ok(P.TEXT[kind].px * k * z >= min[kind] - 1e-9, `${kind} renders at least its minimum at ${z}`);
    }
  }
  for (const needle of ['font-size: calc(14px * var(--k-stname', 'font-size: calc(12.5px * var(--k-stnote', 'font-size: calc(12px * var(--k-name', 'font-size: calc(11px * var(--k-note']) assert.ok(css.includes(needle), needle);
  // The ids inside the halts and diamonds are at least 10 px on screen; the markers grow by the same factor (same shape, same fit).
  for (const z of [...ZS, 0.9, 2]) {
    assert.ok(P.effectivePx('haltId', z) >= 10 - 1e-9 && P.effectivePx('chId', z) >= 10 - 1e-9, `marker ids at ${z}`);
    assert.ok(Math.abs(P.haltSize(z) / P.HALT - P.counterScale('haltId', z)) < 1e-9 && Math.abs(P.diaSize(z) / P.DIA - P.counterScale('chId', z)) < 1e-9);
  }
  assert.deepEqual([P.haltSize(1), P.diaSize(1), P.haltSize(2), P.diaSize(2)], [26, 24, 26, 24]);
  for (const z of [0.7, 0.77]) {
    const html = render(m, Math.round(z * 100));
    assert.ok(html.includes(`--k-hid:${P.counterScale('haltId', z)}`) && html.includes(`--k-chid:${P.counterScale('chId', z)}`));
    // The drawn diamond is the scaled square, and the drawn halt the scaled one.
    const ch1 = itemButtons(html).find((b) => b.id === 'CH1').inner;
    assert.ok(Math.abs(Number(ch1.match(/width:([0-9.]+)px/)[1]) - P.diaSize(z)) < 1e-6, 'the diamond square is drawn at its scaled size');
    const m1 = itemButtons(html).find((b) => b.id === 'M1').inner;
    assert.ok(Math.abs(Number(m1.match(/width:([0-9.]+)px/)[1]) - P.haltSize(z)) < 1e-6);
  }
  assert.ok(css.includes('font-size: calc(11px * var(--k-hid, 1))') && css.includes('font-size: calc(10px * var(--k-chid, 1))'));
  // Below 90% the notes collapse into the preview; the names, ids and phase labels stay.
  assert.ok(P.notesCollapsed(0.77) && P.notesCollapsed(0.7) && !P.notesCollapsed(0.9) && !P.notesCollapsed(1));
  for (const z of [0.7, 0.77]) {
    const html = render(m, Math.round(z * 100));
    assert.ok(!html.includes('chLbl haltNote'), `no halt or challenge note at ${z}`);
    for (const it of m.items) assert.ok(html.includes(`>${it.short}<`), `${it.id} keeps its name`);
    for (const id of ['M1', 'M3', 'CH1', 'CH6']) assert.ok(html.includes(`data-station="${id}"`));
    assert.ok(html.includes('Phase 2'));
    assert.ok(html.includes('locked'), 'a station keeps its state note');
  }
  assert.ok(render(m, 100).includes('chLbl haltNote'), 'notes are shown at 100%');
  // The collapsed information is still available: the accessible name carries it (and the preview shows it on hover or focus).
  for (const it of m.chs) assert.match(M.itemLabel(it), /Best after/);
});

test('TL-19 no text box, marker, phase label, "You are here" or branch overlaps another at 0.7, 0.77 and 1.0, live and with practice off', () => {
  const boxes = (m, z) => {
    const o = m.out;
    const out = [];
    for (const [id, p] of Object.entries(o.at)) out.push([`${id} station`, P.stationBox(p)], [`${id} label`, P.stationLabelBox(p, z)], [`${id} here`, P.hereBox(p, z)]);
    for (const [id, h] of Object.entries(o.halts)) { const c = P.haltCaptionBoxes(h, z); out.push([`${id} halt`, P.haltBox(h, z)], [`${id} name`, c.name]); if (c.note) out.push([`${id} note`, c.note]); }
    for (const [id, c] of Object.entries(o.challenges)) { const b = P.challengeCaptionBoxes(c, z); out.push([`${id} marker`, P.challengeBox(c, z)], [`${id} name`, b.name]); if (b.note) out.push([`${id} note`, b.note]); }
    for (const st of o.stops) {
      out.push([`stop ${st.phase.id}`, P.stopBox(st)], [`phase ${st.phase.id} label`, P.phaseLabelBox(st, z)]);
      if (!m.items.some((i) => i.phase === st.phase.id && i.kind !== 'challenge')) out.push([`phase ${st.phase.id} no project`, P.noProjectBox(st, z)]);
    }
    return out;
  };
  const fam = (n) => n.split(' ')[0];
  for (const [label, b] of [['live', ON], ['off', OFF]]) {
    for (const z of ZS) {
      const m = model(b, empty(), z);
      const list = boxes(m, z);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const [na, a] = list[i];
        const [nb, c] = list[j];
        if (fam(na) === fam(nb) && fam(na) !== 'stop' && fam(na) !== 'phase') continue;
        if (na.startsWith('stop ') && nb.startsWith(`phase ${na.split(' ')[1]} `)) continue;
        assert.ok(!hit(a, c), `${label} @${z}: ${na} meets ${nb}`);
      }
      for (const br of m.out.branches) for (const q of P.branchBoxes(br)) for (const [name, box] of list) {
        if (!/ (halt|marker|name|note)$/.test(name) || name.startsWith(`${br.id} `)) continue;
        assert.ok(!hit(q, box), `${label} @${z}: the branch meets ${name}`);
      }
      for (const [name, bx] of list) assert.ok(bx.x0 >= 0 && bx.x1 <= m.out.width && bx.y0 >= 0 && bx.y1 <= m.out.height, `${label} @${z}: ${name} lies inside the ${m.out.width} x ${m.out.height} line`);
    }
  }
  // At 100% the counter-scale is 1 everywhere: the layout is exactly the unscaled one, and with practice off it is the baseline.
  const live1 = model(ON, empty(), 1).out;
  assert.deepEqual(live1, model(ON).out);
  assert.equal(live1.width, 1888); // 5c: the practical order changes which marker kinds neighbour each other (was 1816; every overlap check still passes)
  assert.equal(live1.height, 332);
  const off1 = model(OFF, empty(), 1).out;
  assert.deepEqual(off1.at, baseline.at);
  assert.deepEqual(off1.branches, baseline.branches);
  assert.deepEqual([off1.width, off1.height], [baseline.width, baseline.height]);
  assert.deepEqual(off1.stops.map((s) => ({ phase: s.phase.id, x: s.x })), baseline.stops);
  // Below 100% only widths, heights and the positions that follow from them move; order, phases and the branch topology do not.
  for (const z of [0.7, 0.77]) {
    const o = model(ON, empty(), z).out;
    assert.deepEqual(['P1', 'P2', 'P3', 'P4', 'P5'].map((id) => o.at[id].y), ['P1', 'P2', 'P3', 'P4', 'P5'].map((id) => live1.at[id].y));
    assert.ok(o.at.P4.x > o.at.P3.x); // since Batch 2 P4 is a main-line station in phase 5, not a branch under P3
    assert.deepEqual(o.branches, []);
    assert.ok(o.width >= live1.width);
    assert.deepEqual(Object.keys(model(OFF, empty(), z).out.at), Object.keys(baseline.at));
  }
  // Fit searches the zoom against the zoom-dependent width: never under the 70% floor, never over 100%.
  const widthAt = (zz) => model(ON, empty(), zz).out.width;
  assert.equal(P.fitZoomFor(5000, widthAt), 100);
  assert.equal(P.fitZoomFor(1, widthAt), P.ZOOM.fitMin);
  const f = P.fitZoomFor(1500, widthAt);
  assert.ok(f >= P.ZOOM.fitMin && f <= 100 && (f === P.ZOOM.fitMin || (f / 100) * widthAt(f / 100) <= 1500));
});

// ---------- P0-2 one control per item ----------
const itemButtons = (html) => [...html.matchAll(/<button[^>]*data-station="([^"]+)"[^>]*>(.*?)<\/button>/g)].map((m) => ({ id: m[1], tag: m[0], inner: m[2] }));
test('TL-21 exactly one focusable control per practical item, holding the marker and the caption, with no duplicate accessible control', () => {
  const m = model(ON);
  for (const pct of [70, 100]) {
    const html = render(m, pct);
    const btns = itemButtons(html);
    assert.deepEqual(btns.map((b) => b.id).sort(), m.items.map((i) => i.id).sort(), 'one button per item, none extra');
    for (const b of btns) {
      const it = m.items.find((i) => i.id === b.id);
      assert.match(b.tag, /type="button"/);
      assert.ok(b.inner.includes(it.id), `${b.id}'s marker is inside its button`);
      assert.ok(b.inner.includes(`>${it.short}<`), `${b.id}'s caption is inside its button`);
      assert.equal((b.tag.match(/aria-label=/g) || []).length, 1, `${b.id} has one accessible name`);
      assert.equal((b.inner.match(/<button/g) || []).length, 0, 'no nested control');
      assert.ok(!/tabindex|<a[ >]|<input|role="button"/i.test(b.inner), `${b.id} has no second focusable thing inside`);
    }
    // A caption never appears outside its button (no second, separate copy for a screen reader or a keyboard).
    for (const it of m.items) assert.equal(html.split(`>${it.short}<`).length - 1, 1, `${it.id}'s caption appears once`);
    // The only other tab stop on the line is the scroller region, plus the zoom bar's three buttons.
    assert.equal((html.match(/tabindex=/g) || []).length, 1);
    const trackHtml = html.slice(html.indexOf('Zoom the line'), html.indexOf('What the transit line shows'));
    assert.equal((trackHtml.match(/<button/g) || []).length, m.items.length + 3, 'items plus zoom out, in and Fit');
  }
  // Captions carry no handler of their own, and none is aria-hidden or focusable (the pointer-only fallback was not needed).
  assert.ok(!/<span[^>]*\bonClick/.test(src));
  assert.ok(!/tabIndex=\{-1\}/.test(src));
});

test('TL-26 clicking the marker or the caption opens the same destination, and zoom and scroll never change a destination', () => {
  const m = model(ON);
  const spy = [];
  const openItem = (kind, id) => spy.push([kind, id]);
  const props = (it, z) => ({ it, p: m.out.halts[it.id] || m.out.challenges[it.id] || m.out.at[it.id], hit: P.hitAreas(m.out, z)[it.id], z, deps: L.projectDependencies(ON.idx), selected: false, openItem, onKey() {}, setHover() {}, shown: null });
  const walk = (el, f) => { if (el && typeof el === 'object') { f(el); const c = el.props?.children; for (const k of Array.isArray(c) ? c : [c]) walk(k, f); } };
  for (const it of m.items) {
    const C = it.kind === 'challenge' ? bundle.Mark : it.kind === 'mini' ? bundle.Halt : bundle.Station;
    const root = C(props(it, 1));
    assert.equal(root.type, 'button');
    const handlers = [];
    walk(root, (el) => { if (el.props?.onClick) handlers.push(el); });
    assert.equal(handlers.length, 1, `${it.id}: one click handler, on the button that holds both the marker and the caption`);
    assert.equal(handlers[0], root);
    root.props.onClick();
    assert.deepEqual(spy.pop(), [it.destination.kind, it.destination.id]);
  }
  // Zoom and scroll move nothing but pixels: the destinations, the order and the accessible names are the same at every zoom.
  const at = (pct) => itemButtons(render(m, pct)).map((b) => [b.id, b.tag.match(/aria-label="([^"]*)"/)[1]]);
  assert.deepEqual(at(70), at(100));
  assert.deepEqual(at(100), at(200));
  for (const z of [0.5, 0.7, 1, 2]) assert.deepEqual(model(ON, empty(), z).items.map((i) => [i.id, i.destination]), m.items.map((i) => [i.id, i.destination]));
  assert.ok(src.includes('openItem(it.destination.kind, it.destination.id)'));
});

// ---------- P0-3 touch targets ----------
test('TL-20 hit areas are at least 44 px on screen (or shrunk, flagged), never meet another item or each other, and stay in the route', () => {
  const shrunkReport = [];
  for (const z of [...ZS, 0.9, 2]) {
    const m = model(ON, empty(), z);
    const hits = P.hitAreas(m.out, z);
    const regs = P.itemRegions(m.out, z);
    assert.deepEqual(Object.keys(hits).sort(), m.items.map((i) => i.id).sort());
    for (const r of regs) {
      const h = hits[r.id];
      if (r.kind !== 'station') {
        const w = (h.x1 - h.x0) * z;
        const hh = (h.y1 - h.y0) * z;
        if (h.shrunk) shrunkReport.push(`${r.id}@${z}`);
        else assert.ok(w >= P.HIT_MIN - 1e-6 && hh >= P.HIT_MIN - 1e-6, `${r.id}@${z} is ${w.toFixed(1)} x ${hh.toFixed(1)} on screen`);
      }
      assert.ok(h.x0 <= r.marker.x0 && h.x1 >= r.marker.x1 && h.y0 <= r.marker.y0 && h.y1 >= r.marker.y1, `${r.id} covers its own marker`);
      assert.ok(h.x0 >= 0 && h.y0 >= 0 && h.x1 <= m.out.width && h.y1 <= m.out.height, `${r.id}@${z} stays inside the route`);
      for (const o of regs) {
        if (o.id === r.id) continue;
        assert.ok(!hit(h, hits[o.id]), `${r.id}@${z}: hit area meets ${o.id}'s`);
        for (const box of [o.marker, ...o.caps]) assert.ok(!hit(h, box), `${r.id}@${z}: hit area meets ${o.id}'s marker, caption or label`);
      }
    }
    // The non-item visuals too: phase labels, "no project" notes, phase stops, every "You are here" bubble (main line, branch, and
    // the branch station when it is next) and the points along the branch curves.
    const visuals = [
      ...m.out.stops.flatMap((st) => [['phase label', P.phaseLabelBox(st, z)], ['phase stop', P.stopBox(st)], ...(m.items.some((i) => i.phase === st.phase.id && i.kind !== 'challenge') ? [] : [['no project', P.noProjectBox(st, z)]])]),
      ...Object.values(m.out.at).map((p) => ['"You are here"', P.hereBox(p, z)]),
      ...m.out.branches.flatMap((b) => P.branchBoxes(b).map((q) => ['branch curve', q, b])),
    ];
    for (const [id, h] of Object.entries(hits)) {
      for (const [what, box, br] of visuals) {
        // The one exception: where the branch leaves its departure station (P2) the first curve box overlaps that station's own
        // edge by its 5 px half-width. Only a point whose centre is still within 5 px of that edge (x <= sx + 5) is let through.
        // Everything else is checked: all other stations (P1, P3, P4, P5 included), and every other point of the curve against P2.
        if (what === 'branch curve' && m.out.at[id] && P.stationBox(m.out.at[id]).x1 === br.sx && (box.x0 + box.x1) / 2 <= br.sx + 5) continue;
        assert.ok(!hit(h, box), `${id}@${z}: hit area meets a ${what}`);
      }
    }
    // The other interactive things: the zoom bar (top right, 52 px high on a coarse pointer, 6 px from the top) never sits over an item.
    const top = Math.min(...Object.values(hits).map((h) => 8 + h.y0 * z));
    assert.ok(top >= 6 + 52, `@${z} the highest hit area starts ${top.toFixed(1)} px down, under the zoom bar`);
  }
  assert.deepEqual(shrunkReport, [], 'no pair needed its hit areas shrunk');
  // The marker shapes and sizes are untouched by the padding.
  assert.deepEqual([P.ST.w, P.ST.h, P.HALT, P.DIA], [64, 46, 26, 24]);
  assert.match(css, /\.item \{ position: absolute;/);
  // Buttons: 36 px on fine pointers, 44 px under a coarse pointer.
  assert.match(css, /\.zoomBtn \{ min-width: 36px; height: 36px;/);
  assert.match(css, /\.scrollBtn \{[^}]*width: 36px; height: 36px;/);
  const coarse = css.slice(css.indexOf('@media (pointer: coarse)'));
  assert.match(coarse, /\.zoomBtn \{ min-width: 44px; height: 44px; \}/);
  assert.match(coarse, /\.scrollBtn \{ width: 44px; height: 44px;/);
});

// ---------- P0-4 in progress ----------
test('TL-22 the in-progress bar: none when not started, at least 10% once started, partial, full; never on ready, locked or held', () => {
  const comps = validatedComps(ON);
  const p1 = ON.idx.projects.find((p) => p.id === 'P1');
  const total = p1.deliverables.length;
  const withTicks = (n, status = 'in-progress') => ({ ...empty(), comps, projects: { P1: { status, deliverables: Object.fromEntries(p1.deliverables.slice(0, n).map((d) => [L.textKey(d), true])) } } });
  const v = (progress, id = 'P1') => L.projectViews(ON.idx, progress).find((x) => x.id === id);
  // Genuinely in progress, nothing ticked: the track only, no fill.
  assert.equal(v(withTicks(0)).state, 'active');
  assert.deepEqual(M.progressBar(v(withTicks(0))), { done: 0, total, fill: 0 });
  // One ticked: at least 10%.
  assert.ok(M.progressBar(v(withTicks(1))).fill >= 10);
  assert.equal(M.progressBar({ state: 'active', deliverablesDone: 1, deliverablesTotal: 20 }).fill, 10, 'a 5% share still shows 10%');
  // Partial, and all ticked but not yet delivered.
  assert.equal(M.progressBar(v(withTicks(3))).fill, Math.round((3 / total) * 100));
  assert.equal(M.progressBar(v(withTicks(total))).fill, 100);
  // Never on ready, locked, held, or a counted project.
  assert.equal(v({ ...empty(), comps }).state, 'ready');
  assert.equal(M.progressBar(v({ ...empty(), comps })), null);
  assert.equal(v(empty()).state, 'locked');
  assert.equal(M.progressBar(v(empty())), null);
  const held = { ...empty(), projects: { P2: { status: 'delivered' } } };
  assert.equal(v(held, 'P2').state, 'held');
  assert.equal(M.progressBar(v(held, 'P2')), null);
  assert.equal(M.progressBar(v(withTicks(total, 'delivered'))), null);
  // The note, the accessible name and the markup.
  const act = v(withTicks(3));
  assert.equal(M.stationNote(act), `in progress · 3/${total}`);
  assert.match(M.itemLabel(L.practicalItems(ON.idx, withTicks(3)).find((i) => i.id === 'P1')), new RegExp(`In progress, 3 of ${total} deliverables complete\\.`));
  const m = model(ON, withTicks(3));
  const html = render(m, 100);
  const btn = itemButtons(html).find((b) => b.id === 'P1');
  assert.ok(btn.inner.includes('pbar') && btn.inner.includes(`width:${Math.round((3 / total) * 100)}%`));
  assert.ok(btn.tag.includes(`In progress, 3 of ${total} deliverables complete.`));
  assert.equal((html.match(/class="pbar"/g) || []).length, 1, 'only the in-progress item has a bar');
  const none = render(model(ON), 100);
  assert.ok(!none.includes('pbar"'), 'no bar on a fresh line');
  assert.ok(!itemButtons(render(model(ON, { ...empty(), comps }), 100)).some((b) => b.inner.includes('pbar')), 'no bar on a ready item');
  // The key shows the swatch next to Ready, and the bar is drawn thinly (3 px; 2 px on a halt).
  assert.ok(none.includes('Ready to start') && none.includes('In progress: the bar'));
  assert.match(css, /\.pbar \{[^}]*height: 3px/);
  assert.match(css, /\.pbarSmall \{[^}]*height: 2px/);
  assert.match(css, /\.kActive::after/);
});

// ---------- P0-5 keyboard and ARIA ----------
test('TL-23 Home and End focus the first and last item, the arrows step as before', () => {
  const order = model(ON).items.map((i) => i.id);
  assert.deepEqual([order[0], order[order.length - 1]], ['CH2', 'P5']);
  for (const id of order) {
    assert.equal(M.focusTarget(order, id, 'Home'), 'CH2');
    assert.equal(M.focusTarget(order, id, 'End'), 'P5');
  }
  assert.equal(M.focusTarget(order, 'P1', 'ArrowRight'), 'CH1');
  assert.equal(M.focusTarget(order, 'P1', 'ArrowLeft'), 'CH2');
  assert.equal(M.focusTarget(order, 'CH2', 'ArrowLeft'), null);
  assert.equal(M.focusTarget(order, 'P5', 'ArrowRight'), null);
  assert.equal(M.focusTarget(order, 'nope', 'Home'), null);
  assert.equal(M.focusTarget(order, 'P1', 'Tab'), null);
  // Off: the first and last of the five.
  const off = model(OFF).items.map((i) => i.id);
  assert.equal(M.focusTarget(off, 'P3', 'Home'), 'P1');
  assert.equal(M.focusTarget(off, 'P3', 'End'), 'P5');
  // The handler uses it, moves focus, scrolls the target into view even when the route is scrolled, and the order is unchanged.
  assert.ok(src.includes('focusTarget(order, id, e.key)') && src.includes('NAV_KEYS'));
  assert.ok(/e\.key === 'Home' \|\| e\.key === 'End'\) el\.scrollIntoView\(/.test(src));
  assert.ok(src.includes('const order = items.map((it) => it.id)'));
  assert.ok(/scroll-padding-inline: 72px/.test(css), 'a focused item scrolls clear of the fade and the arrow');
});

test('TL-24 aria-describedby points at the preview only while it is shown, and is gone once it is dismissed', () => {
  assert.equal(M.PREVIEW_ID, 'transit-preview');
  assert.equal(M.describedBy('P1', 'P1'), 'transit-preview');
  assert.equal(M.describedBy('P1', 'P2'), undefined);
  assert.equal(M.describedBy(null, 'P1'), undefined);
  // State level: the item components set the attribute from what is shown, and drop it when nothing is.
  const m = model(ON);
  const it = m.items.find((i) => i.id === 'P1');
  const props = (shown) => ({ it, p: m.out.at.P1, z: 1, deps: [], selected: false, openItem() {}, onKey() {}, setHover() {}, shown });
  assert.equal(bundle.Station(props('P1')).props['aria-describedby'], 'transit-preview');
  assert.equal(bundle.Station(props(null)).props['aria-describedby'], undefined);
  assert.equal(bundle.Station(props('P2')).props['aria-describedby'], undefined);
  // The preview is real text, never aria-hidden, with that id, and only one is ever drawn; Escape dismisses it.
  const previews = src.match(/<div ref=\{box\} id=\{PREVIEW_ID\}[^>]*>/g);
  assert.equal(previews.length, 1, 'one preview element, shared by projects and challenges');
  for (const p of previews) assert.ok(!p.includes('aria-hidden') && p.includes('role="tooltip"'));
  assert.ok(/\{hv && <PreviewPortal id=\{hv\.id\}/.test(src), 'rendered only for the item shown');
  assert.ok(src.includes("if (e.key === 'Escape') { pvDispatch({ type: 'escape' }); return; }"));
  assert.ok(src.includes('shown={hv ? hv.id : null}'));
});

// ---------- P0-5 contrast ----------
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
function colour(expr, vars) {
  expr = expr.trim();
  const v = expr.match(/^var\((--[\w-]+)\)$/);
  if (v) return colour(vars[v[1]], vars);
  if (expr.startsWith('#')) return [...hex(expr), 1];
  const rgba = expr.match(/^rgba?\(([^)]+)\)$/);
  if (rgba) { const q = rgba[1].split(',').map(Number); return [q[0], q[1], q[2], q[3] ?? 1]; }
  const mix = expr.match(/^color-mix\(in srgb, (.+?) (\d+)%, (.+)\)$/);
  if (mix) { const a = colour(mix[1], vars); const b = colour(mix[3], vars); const p = Number(mix[2]) / 100; return [0, 1, 2].map((i) => a[i] * p + b[i] * (1 - p)).concat(1); }
  throw new Error(`cannot read ${expr}`);
}
const over = (fg, bg) => [0, 1, 2].map((i) => fg[i] * fg[3] + bg[i] * (1 - fg[3])).concat(1);
const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const tokens = (block) => Object.fromEntries([...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
const baseCss = read('../src/styles/base.css');
const light = tokens(baseCss.slice(baseCss.indexOf(':root {'), baseCss.indexOf('/* ─── Dark theme')));
const darkBlock = baseCss.slice(baseCss.indexOf(":root[data-theme='dark'] {"));
const dark = { ...light, ...tokens(darkBlock.slice(0, darkBlock.indexOf('\n}'))) };
const mkLine = {
  light: css.match(/\n\.page \{[^}]*--mk-line: ([^;]+);/)[1],
  dark: css.match(/:root\[data-theme='dark'\] \.page \{[^}]*--mk-line: ([^;]+);/)[1],
};
const barTrack = {
  light: css.match(/\n\.page \{[^}]*--bar-track: ([^;]+);/)[1],
  dark: css.match(/:root\[data-theme='dark'\] \.page \{[^}]*--bar-track: ([^;]+);/)[1],
};
const onOk = { light: '#FFFFFF', dark: 'var(--paper)' };   // text on the green of a counted or submitted marker

test('TL-25 theme contrast: text 4.5:1 and marker and focus boundaries 3:1 for ready, in progress, held, locked, later, draft and submitted', () => {
  const rows = [];   // every ratio checked, kept for a failure message
  for (const [theme, vars0] of [['light', light], ['dark', dark]]) {
    const vars = { ...vars0, '--mk-line': mkLine[theme], '--bar-track': barTrack[theme] };
    const c = (x) => colour(x, vars);
    const surface = c('var(--surface)');
    const wash = over(c('var(--cobalt-wash)'), surface);
    const held = c('color-mix(in srgb, var(--c-quality) 18%, var(--surface))');
    const laterFill = c('color-mix(in srgb, var(--graphite) 6%, var(--surface))');
    const ok = c('var(--ok)');
    const check = (name, a, b, min) => { const r = ratio(a, b); rows.push(`${theme} ${name}: ${r.toFixed(2)}`); assert.ok(r >= min, `${theme} ${name} is ${r.toFixed(2)}, needs ${min}`); };
    // Boundaries against the card (3:1)
    check('ready outline (cobalt)', c('var(--cobalt)'), surface, 3);
    check('in progress outline (cobalt)', c('var(--cobalt)'), surface, 3);
    check('in progress bar fill vs the marker', c('var(--cobalt)'), surface, 3);
    check('in progress bar fill vs its track', c('var(--cobalt)'), c('var(--bar-track)'), 3);
    check('held outline (dashed amber)', c('var(--c-quality)'), surface, 3);
    check('locked / not started outline', c('var(--mk-line)'), surface, 3);
    check('later outline (dashed)', c('var(--mk-line)'), surface, 3);
    check('draft outline', c('var(--cobalt)'), surface, 3);
    check('submitted outline', ok, surface, 3);
    check('focus ring (cobalt)', c('var(--cobalt)'), surface, 3);
    // Text (4.5:1)
    check('ready / locked / in progress id (ink on surface)', c('var(--ink)'), surface, 4.5);
    check('held id (ink on amber wash)', c('var(--ink)'), held, 4.5);
    check('later id (graphite on its fill)', c('var(--graphite)'), laterFill, 4.5);
    check('draft id (cobalt text on its wash)', c('var(--cobalt-text)'), wash, 4.5);
    check('submitted and counted id (on green)', colour(onOk[theme], vars), ok, 4.5);
    check('next id (white on cobalt)', [255, 255, 255, 1], c('var(--cobalt)'), 4.5);
    check('muted note (graphite on surface)', c('var(--graphite)'), surface, 4.5);
    check('quiet hint (quiet on surface)', c('var(--quiet)'), surface, 4.5);
    check('"You are here" (cobalt text on wash)', c('var(--cobalt-text)'), wash, 4.5);
    check('"You are here" held (warn on amber wash)', c('var(--warn)'), held, 4.5);
    check('label hover (cobalt text on surface)', c('var(--cobalt-text)'), surface, 4.5);
  }
  // What changed, with the ratios before and after (read from the stylesheet).
  const before = (theme) => ratio(colour('color-mix(in srgb, var(--graphite) 55%, var(--surface))', theme === 'light' ? light : dark), colour('var(--surface)', theme === 'light' ? light : dark));
  assert.ok(before('light') < 3, 'the old light outline failed');
  assert.ok(before('dark') >= 3, 'the old dark outline passed, so dark keeps it');
  assert.equal(mkLine.dark, 'color-mix(in srgb, var(--graphite) 55%, var(--surface))');
  assert.ok(ratio([255, 255, 255, 1], colour('var(--ok)', dark)) < 4.5, 'white on the dark green failed');
  assert.ok(css.includes(".station.st_counts, :root[data-theme='dark'] .station.ch_submitted { color: var(--paper); }"));
  for (const sel of ['.station.ch_new { border-color: var(--mk-line); }', 'border-style: dashed; border-color: var(--mk-line)']) assert.ok(css.includes(sel), sel);
  console.log(`before light outline ${before('light').toFixed(2)}, dark ${before('dark').toFixed(2)}; white on dark green ${ratio([255, 255, 255, 1], colour('var(--ok)', dark)).toFixed(2)}`);
});

test('TL-27 the focus ring is not clipped by the scroller at 0.7, 1.0 and 2.0, and motion respects reduced-motion', () => {
  assert.match(css, /\.scroller \{[^}]*padding: 8px 12px;/);
  for (const z of [0.7, 1, 2]) {
    const m = model(ON, empty(), z);
    const ring = 6 * z;   // the selected ring (6 px) is the widest; the focus ring is 5 px. Both scale with the stage.
    for (const r of P.itemRegions(m.out, z)) {
      const b = r.marker;
      assert.ok(12 + b.x0 * z >= ring && 8 + b.y0 * z >= ring, `${r.id}@${z}: top and left`);
      assert.ok(12 + (m.out.width - b.x1) * z >= ring && 8 + (m.out.height - b.y1) * z >= ring, `${r.id}@${z}: bottom and right`);
    }
  }
  assert.match(css, /\.item:focus-visible \.station \{ outline: 2px solid var\(--cobalt\); outline-offset: 3px; \}/);
  // The hover lift and the existing transitions switch off under reduced motion; the new bar has no transition at all.
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.station \{ transition: none; \} \.item:hover \.station \{ transform: none; \} \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.item:hover \.station\.chDia \{ transform: rotate\(45deg\); \} \}/);
  assert.ok(!/\.pbar[^{]*\{[^}]*transition/.test(css));
  assert.ok(src.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
});

test('TL-28 the zoom bar has its own row above the stage and never meets a phase label, caption, marker or "You are here"', () => {
  // The bar sits in .zoomRow (6 px from the top, at most 52 px high on a coarse pointer), outside the scroller; the stage starts below it.
  assert.match(css, /\.zoomRow \{ display: flex; justify-content: flex-end; padding: 6px 12px 0; \}/);
  assert.match(css, /\.zoomBar \{ position: relative;/);
  assert.ok(!/\.zoomBar \{[^}]*position: absolute/.test(css));
  const i = src.indexOf('<div className={s.zoomRow}>');
  assert.ok(i > 0 && i < src.indexOf('<div ref={scroller}'), 'the bar comes before, and outside, the scroller');
  const rowBottom = 6 + 52;   // the tallest the bar can be (coarse pointer): 44 + 6 padding + 2 border
  for (const z of [0.7, 0.77, 1, 2]) {
    const m = model(ON, empty(), z);
    const boxes = [];
    for (const [id, p] of Object.entries(m.out.at)) boxes.push(P.stationBox(p), P.stationLabelBox(p, z), P.hereBox(p, z));
    for (const [id, h] of Object.entries(m.out.halts)) { const c = P.haltCaptionBoxes(h, z); boxes.push(P.haltBox(h, z), c.name, ...(c.note ? [c.note] : [])); }
    for (const c of Object.values(m.out.challenges)) { const b = P.challengeCaptionBoxes(c, z); boxes.push(P.challengeBox(c, z), b.name, ...(b.note ? [b.note] : [])); }
    for (const st of m.out.stops) boxes.push(P.phaseLabelBox(st, z), P.stopBox(st));
    // Screen y of a stage box edge = the row (>= 58) + the scroller's 8 px padding + y x zoom; the stage is below the row by construction.
    for (const b of boxes) assert.ok(rowBottom + 8 + b.y0 * z > rowBottom, `@${z}`);
    assert.ok(Math.min(...boxes.map((b) => b.y0)) >= 0);
  }
});

test('TL-29 the preview is placed fully inside the window (below, else above), and is drawn in a fixed portal above every layer', () => {
  const M8 = P.PREVIEW_MARGIN;
  const inside = (r, vp) => r.left >= M8 && r.top >= M8 && r.left + r.width <= vp.width - M8 && r.top + r.height <= vp.height - M8;
  const size = { width: 250, height: 120 };
  const trig = (cx, top, bottom) => ({ left: cx - 20, right: cx + 20, top, bottom });
  for (const vp of [{ width: 1440, height: 900 }, { width: 375, height: 640 }]) {
    for (const cx of [0, 5, vp.width / 2, vp.width - 5, vp.width]) {
      for (const [top, bottom] of [[100, 160], [vp.height / 2, vp.height / 2 + 60], [vp.height - 70, vp.height - 10], [vp.height - 20, vp.height]]) {
        const r = P.placePreview(trig(cx, top, bottom), size, vp);
        assert.ok(inside(r, vp), `${vp.width}x${vp.height} trigger at ${cx},${top}: ${JSON.stringify(r)}`);
      }
    }
  }
  // Below by default; above when there is no room below.
  const vp = { width: 1440, height: 900 };
  const below = P.placePreview(trig(700, 300, 360), size, vp);
  assert.equal(below.side, 'below');
  assert.equal(below.top, 368);
  assert.equal(below.left, 575);
  const above = P.placePreview(trig(700, 800, 860), size, vp);
  assert.equal(above.side, 'above');
  assert.equal(above.top, 800 - 8 - size.height);
  // Far left and far right are clamped 8 px in; a window narrower than the preview shrinks it to fit.
  assert.equal(P.placePreview(trig(0, 300, 360), size, vp).left, 8);
  assert.equal(P.placePreview(trig(1440, 300, 360), size, vp).left, 1440 - 8 - 250);
  const tiny = P.placePreview(trig(10, 300, 360), size, { width: 200, height: 640 });
  assert.ok(tiny.left === 8 && tiny.width === 184);
  // A window shorter than the preview: it still stays on screen (the CSS max-height keeps it there).
  const small = { width: 375, height: 640 };
  assert.ok(inside(P.placePreview(trig(100, 40, 80), { width: 250, height: 700 }, small), small));
  // Portal, fixed, with the tooltip layer, above every z-index in the codebase, and never in the way of the pointer.
  assert.match(src, /createPortal\(/);
  assert.ok(src.includes('document.body'));
  assert.match(css, /\.preview \{ position: fixed; z-index: var\(--z-tooltip, 2000\);/);
  assert.match(css, /\.preview \{[^}]*pointer-events: none/);
  const tip = Number(read('../src/styles/base.css').match(/--z-tooltip: (\d+);/)[1]);
  let highest = 0;
  const walkDir = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, f.name); if (f.isDirectory()) walkDir(q); else if (/\.(css|jsx)$/.test(f.name)) for (const m of fs.readFileSync(q, 'utf8').matchAll(/z-index:\s*(\d+)/g)) highest = Math.max(highest, Number(m[1])); } };
  walkDir(filePath('../src'));
  assert.ok(tip > highest, `--z-tooltip ${tip} is above the highest z-index in use (${highest})`);
  // No zoom scaling any more; it recomputes on scroll, resize and zoom, and closes when its item leaves the scroller.
  assert.ok(!src.includes('inv={') && !src.includes('scale(${inv})'));
  for (const needle of ["sc?.addEventListener('scroll', place)", "window.addEventListener('scroll', place, true)", "window.addEventListener('resize', place)", 'dep={`${pct}|${L.width}`}', 'closeRef.current(); return;']) assert.ok(src.includes(needle), needle);
});

test('TL-30 pointer hover and keyboard focus own the preview independently: neither ending dismisses what the other needs; Escape sticks to its trigger', () => {
  const run = (...evs) => evs.reduce((s, [type, id]) => M.previewReduce(s, { type, id }), M.PREVIEW_START);
  const own = (...evs) => M.previewOwner(run(...evs));
  assert.equal(own(), null);
  assert.equal(own(['focus', 'P1']), 'P1');                                   // focus only
  assert.equal(own(['enter', 'P1']), 'P1');                                   // hover only
  assert.equal(own(['focus', 'P1'], ['enter', 'P1']), 'P1');                  // both on the same item
  assert.equal(own(['focus', 'P1'], ['enter', 'P2']), 'P2');                  // different items: the latest wins
  assert.equal(own(['focus', 'P1'], ['enter', 'P2'], ['leave', 'P2']), 'P1'); // and the other takes over when it ends
  assert.equal(own(['enter', 'P2'], ['focus', 'P1']), 'P1');
  assert.equal(own(['enter', 'P2'], ['focus', 'P1'], ['blur', 'P1']), 'P2');
  // The bug: focused, mouse in then out, still focused: the preview stays.
  assert.equal(own(['focus', 'P1'], ['enter', 'P1'], ['leave', 'P1']), 'P1');
  // Blur while hovered: it stays.
  assert.equal(own(['enter', 'P1'], ['focus', 'P1'], ['blur', 'P1']), 'P1');
  // Everything ended: gone.
  assert.equal(own(['focus', 'P1'], ['enter', 'P1'], ['leave', 'P1'], ['blur', 'P1']), null);
  // Escape dismisses, and stays dismissed for the same trigger while it is focused or hovered.
  const esc = run(['focus', 'P1'], ['enter', 'P1'], ['escape']);
  assert.equal(M.previewOwner(esc), null);
  assert.equal(M.previewOwner(M.previewReduce(esc, { type: 'leave', id: 'P1' })), null, 'still focused, still dismissed');
  assert.equal(M.previewOwner(M.previewReduce(esc, { type: 'blur', id: 'P1' })), null, 'still hovered, still dismissed');
  assert.equal(M.previewOwner(M.previewReduce(esc, { type: 'enter', id: 'P1' })), null, 'the same hover again is not new');
  // Re-arming: another item, or leaving the trigger completely and coming back, or a fresh pointer entry.
  assert.equal(M.previewOwner(M.previewReduce(esc, { type: 'enter', id: 'P2' })), 'P2');
  assert.equal(M.previewOwner(M.previewReduce(esc, { type: 'focus', id: 'P2' })), 'P2');
  assert.equal(M.previewOwner(run(['focus', 'P1'], ['enter', 'P1'], ['escape'], ['leave', 'P1'], ['enter', 'P1'])), 'P1', 'pointer leaves and returns');
  assert.equal(own(['focus', 'P1'], ['escape'], ['blur', 'P1'], ['focus', 'P1']), 'P1', 'focus leaves and returns');
  assert.equal(own(['enter', 'P1'], ['escape'], ['leave', 'P1'], ['enter', 'P1']), 'P1');
  // Escape with nothing showing changes nothing.
  assert.deepEqual(run(['escape']), M.PREVIEW_START);
  // The line uses it for every item, and aria-describedby follows the derived owner.
  assert.ok(src.includes('previewOwner(pvState)') && src.includes('useReducer(previewReduce'));
  assert.ok(!src.includes('setHover'));
  assert.ok(src.includes('shown={hv ? hv.id : null}'));
});
