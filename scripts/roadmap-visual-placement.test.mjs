// Batch 8b, G-7B-VISUAL (Rule A, ruled 16 Dec 2026): the Topic panel's "Visual" group follows the competency's own placement flag, as the
// competency panel's row badge does. Only a resource the topic's competency does not place falls back to "visual anywhere". The Resources
// filter stays global ("any placement is visual"). Real data, real renders. Run: npm test. In memory only.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as esbuild from 'esbuild';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {}, matchMedia: () => ({ matches: false }) };

const { mergeLadder, learnerCurriculum } = await import('../src/roadmap/ladder.js');
const L = await import('../src/roadmap/logic.js');
const T = await import('../src/roadmap/tabModel.js');
const { sanitize } = await import('../src/roadmap/store.js');

const text = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
const rd = (f) => JSON.parse(text(`../src/content/roadmap/${f}`));
const practice = rd('practice.json');
const merged = mergeLadder(rd('curriculum.json'), rd('ladder.json'), rd('overrides.json'), practice);
const cur = learnerCurriculum(merged.curriculum, practice);
const idx = L.indexCurriculum(cur, rd('evidence.json').layers);
const ctx = { idx, ladder: merged.ladder, progress: sanitize(null, cur), openItem() {}, go() {} };
const decode = (s) => s.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

let B;
before(async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vis-')), 'vis.cjs');
  await esbuild.build({
    entryPoints: [fileURLToPath(new URL('./lib/visual-entry.jsx', import.meta.url))], bundle: true, platform: 'node', format: 'cjs', outfile: out, jsx: 'automatic', logLevel: 'error', define: { 'import.meta.env': '{}' },
    plugins: [{ name: 'css', setup(b) { b.onLoad({ filter: /\.css$/ }, (a) => ({ contents: /\.module\.css$/.test(a.path) ? 'module.exports = new Proxy({}, { get: (_, k) => (typeof k === "string" ? k : "") })' : '', loader: 'js' })); } }],
  });
  B = createRequire(import.meta.url)(out);
});

const lineOf = (comp, res) => comp.learn.filter((l) => l.res === res);
// The titles shown inside the Topic panel's Visual box (empty when the box is absent).
const topicVisualTitles = (topicId) => {
  const html = B.renderTopic(ctx, topicId);
  const m = html.match(/<section class="box box_visual">(.*?)<\/section>/);
  return m ? [...m[1].matchAll(/<a class="rowLink"[^>]*>(.*?)<\/a>/g)].map((x) => decode(x[1])) : [];
};
// Does the competency panel's Learn tab put the visual badge on a row of this resource?
const rowBadges = (compId, res) => {
  const title = idx.resById.get(res).title;
  const rows = B.renderCompetency(ctx, compId).split('<li class="row').slice(1).filter((row) => decode(row).includes(`>${title}</a>`));
  return rows.map((row) => row.includes('data-visual-placement'));
};

// Real (topic, resource) pairs whose resource-level flag and the competency's own placement flag disagree.
const disagree = { placedNotFlagged: [], flaggedNotPlaced: [] };
for (const t of idx.topicById.values()) {
  const comp = idx.byId.get(t.comp);
  for (const x of T.topicResources(idx, t)) {
    const lines = lineOf(comp, x.id);
    if (!lines.length) continue;
    const line = lines.some((l) => l.visual);
    if (line && !x.r.visual) disagree.placedNotFlagged.push({ t, comp, res: x.id, line });
    if (!line && x.r.visual) disagree.flaggedNotPlaced.push({ t, comp, res: x.id, line, global: T.visualResources(idx).has(x.id) });
  }
}

test('VIS-MODEL every (topic, resource) pair: a learn line in the topic\'s competency decides by its own flag; only an unplaced resource falls back to "visual anywhere"; no line pair disagrees with itself', () => {
  let lined = 0; let fallback = 0;
  const anywhere = T.visualResources(idx);
  for (const t of idx.topicById.values()) {
    const comp = idx.byId.get(t.comp);
    for (const x of T.topicResources(idx, t)) {
      const lines = lineOf(comp, x.id);
      if (lines.length) {
        lined += 1;
        assert.equal(new Set(lines.map((l) => Boolean(l.visual))).size, 1, `${t.id}: ${x.id} has two lines in ${comp.id} that disagree`);
        assert.equal(T.topicShowsVisual(idx, t, x.id), Boolean(lines[0].visual), `${t.id} ${x.id}: the line decides, even when it says false`);
      } else {
        fallback += 1;
        assert.equal(T.topicShowsVisual(idx, t, x.id), anywhere.has(x.id), `${t.id} ${x.id}: no line here, so "visual anywhere"`);
      }
    }
  }
  assert.ok(lined > 0 && fallback > 0, 'both paths are exercised by the real data');
});

test('VIS-SURFACES a real resource whose resource-level flag and placement flags disagree: the Topic panel and the competency row badge give the same answer; the Resources filter stays global', () => {
  assert.ok(disagree.placedNotFlagged.length > 0 && disagree.flaggedNotPlaced.length > 0, 'the real data has disagreements in both directions');
  const ids = new Set(T.filterResourceRows(T.resourceRows(idx), { scope: 'all', visual: 'yes' }, { focus: [], phase: 1, progress: ctx.progress, visual: T.visualResources(idx) }).map((r) => r.res));
  const check = (e) => {
    const title = idx.resById.get(e.res).title;
    const inTopicBox = topicVisualTitles(e.t.id).includes(title);
    const badges = rowBadges(e.comp.id, e.res);
    assert.ok(badges.length > 0, `${e.comp.id} lists ${e.res}`);
    assert.ok(badges.every((b) => b === e.line), `${e.comp.id} ${e.res}: the row badge follows the placement flag (${e.line})`);
    assert.equal(inTopicBox, e.line, `${e.t.id} ${e.res}: the Topic panel agrees with the row badge`);
    return ids.has(e.res);
  };
  // Placed as visual but the resource is not flagged: the old Topic panel hid it; now it shows, and the global filter lists it.
  for (const e of disagree.placedNotFlagged.slice(0, 5)) assert.equal(check(e), true, 'the filter lists any resource with a visual placement');
  // Flagged but this competency does not place it as visual: the old Topic panel showed it in Visual; now it does not (no badge either).
  // The global filter says yes only if some OTHER competency places it as visual.
  let sawGlobalYes = false; let sawGlobalNo = false;
  const flagged = [...disagree.flaggedNotPlaced.slice(0, 10), ...disagree.flaggedNotPlaced.filter((e) => !e.global).slice(0, 10)];
  for (const e of flagged) {
    const filterSays = check(e);
    assert.equal(filterSays, e.global, 'the filter is exactly "visual in any placement"');
    sawGlobalYes = sawGlobalYes || filterSays; sawGlobalNo = sawGlobalNo || !filterSays;
  }
  assert.ok(sawGlobalYes, 'some flagged resources are visual in another competency: the filter lists them');
  // Flagged resources with no visual placement anywhere (the 28): never in the filter, never in a Topic Visual box (reached by the fallback).
  const flagOnly = [...idx.resById.values()].filter((r) => r.visual && !T.visualResources(idx).has(r.id));
  assert.ok(flagOnly.length > 0);
  for (const r of flagOnly) {
    assert.equal(ids.has(r.id), false, `${r.id} is not in the filter`);
    const t = [...idx.topicById.values()].find((x) => T.topicResources(idx, x).some((y) => y.id === r.id));
    if (t) { assert.equal(topicVisualTitles(t.id).includes(r.title), false, `${t.id}: ${r.id} has no visual placement anywhere`); sawGlobalNo = true; }
  }
  assert.ok(sawGlobalNo, 'at least one flag-only resource was found in a topic and checked');
  // A single resource whose answer differs by competency: visual in one, not in another. Each surface says what it is defined to say.
  const byRes = new Map();
  for (const c of idx.competencies) for (const l of c.learn) { const m = byRes.get(l.res) || new Map(); m.set(c.id, Boolean(l.visual)); byRes.set(l.res, m); }
  const split = [...byRes].find(([, m]) => new Set(m.values()).size === 2);
  assert.ok(split, 'at least one resource is visual in one competency and not in another');
  const [res, m] = split;
  assert.equal(ids.has(res), true, 'the filter is global: any visual placement');
  for (const [compId, flag] of m) {
    const t = [...idx.topicById.values()].find((x) => x.comp === compId && T.topicResources(idx, x).some((y) => y.id === res));
    if (!t) continue;
    assert.equal(topicVisualTitles(t.id).includes(idx.resById.get(res).title), flag, `${t.id}: ${res} follows ${compId}'s own placement`);
    assert.ok(rowBadges(compId, res).every((b) => b === flag), `${compId}: the badge follows the placement`);
  }
});

test('VIS-NO-DATA-CHANGE no curriculum flag was added, removed or edited: the 129 visual placements and the 104 resource-level flags are as in dev', () => {
  const raw = rd('curriculum.json');
  assert.equal(raw.competencies.reduce((n, c) => n + c.learn.filter((l) => l.visual).length, 0), 129);
  assert.equal(raw.resources.filter((r) => r.visual).length, 104);
  assert.ok(!/\.r\.visual|r\.visual/.test(text('../src/roadmap/TopicDetail.jsx').replace(/\/\/.*$/gm, '')), 'the Topic panel no longer reads the resource-level flag');
});
