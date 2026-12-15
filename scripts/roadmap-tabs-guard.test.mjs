// Batch 5a static guard: no tab invents its own order. The competency views read the shared sequence (tabModel.js, idx.seq) and
// never sort. Strict rule: in the guarded files, a line may not contain .sort( .toSorted( localeCompare .reverse(, the removed
// recommender, the readiness gauge, or a dependents-count ranking, unless the line carries a `// order-ok: <reason>` marker, and the
// markers per file are pinned below (a new one fails the test). The allowlist is only for orders that are NOT a learning order.
// Legacy sites that Batches 5b and 5c still have to migrate are listed in PENDING, each with its file, the exact text, its owner
// batch and its removal condition; the test fails when a listed site disappears (stale), and when tabModel.MIGRATED says a batch is
// in while its entries remain. Run: npm test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window = { addEventListener() {} };
const T = await import('../src/roadmap/tabModel.js');
const L = await import('../src/roadmap/logic.js');

const src = (f) => fs.readFileSync(new URL(`../src/roadmap/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const GUARDED = ['MapView.jsx', 'TodayView.jsx', 'CompetencyDetail.jsx', 'LadderView.jsx', 'Onboarding.jsx', 'canvas/CanvasView.jsx', 'canvas/RungMap.jsx', 'canvas/layout.js', 'canvas/nodes.jsx', 'canvas/Sidebar.jsx', 'canvas/MiniMapNav.jsx', 'tabModel.js', 'ResourcesView.jsx', 'ResourceDetail.jsx', 'TopicDetail.jsx', 'canvas/ResourceMap.jsx'];
// Pinned: the only order-ok markers allowed, and what each is for (none of them orders competencies).
const ORDER_OK = { 'TodayView.jsx': 1 /* activity chronology */, 'LadderView.jsx': 2 /* rungs by number */, 'ResourcesView.jsx': 1 /* platform chips: a filter control */ };
const BANNED = [[/\.sort\(/, '.sort('], [/\.toSorted\(/, '.toSorted('], [/localeCompare/, 'localeCompare'], [/\.reverse\(/, '.reverse('], [/\brecommendations\(/, 'recommendations('],
  [/\bGauge\b/, 'Gauge'], [/dependents\.get\([^)]*\)\??\.length/, 'a dependents count'], [/progress\.focus\.map\(/, 'focus in insertion order (use focusInOrder)'], [/\bpathCompetencies\b/, 'pathCompetencies (file order)'], [/\busedBy\b/, 'idx.usedBy (file order, legacy tier)'], [/\bTIER_RANK\b/, 'the legacy tier ranking'], [/\.tier\b/, 'a read of the legacy tier']];
const TODAY_ONLY = [[/\breadiness\(/, 'readiness('], [/\.pct\b/, 'a readiness percentage']];

export function violations(text, extra = []) {
  const out = [];
  text.split('\n').forEach((line, n) => {
    if (line.includes('// order-ok:')) return;
    for (const [re, name] of [...BANNED, ...extra]) if (re.test(line)) out.push(`${n + 1}: ${name}: ${line.trim().slice(0, 90)}`);
  });
  return out;
}

test('G-ORDER no guarded view sorts, ranks by dependents, uses the old recommender or the gauge, or shows focus in insertion order', () => {
  for (const f of GUARDED) assert.deepEqual(violations(src(f), f === 'TodayView.jsx' ? TODAY_ONLY : []), [], f);
});

test('G-ORDER the order-ok markers are pinned: each carries a reason, and none was added', () => {
  for (const f of GUARDED) {
    const marks = src(f).split('\n').filter((l) => l.includes('// order-ok:'));
    assert.equal(marks.length, ORDER_OK[f] || 0, f);
    for (const m of marks) assert.match(m, /order-ok: \S+ \S+/, `${f}: a marker needs a reason`);
  }
});

test('G-ORDER the guard catches what it is for (checked on in-memory copies, never on the files)', () => {
  for (const bad of ['list.sort((a, b) => a.t.localeCompare(b.t))', 'x.toSorted()', 'const r = recommendations(idx, p, 5);', '<Gauge value={1} />', 'idx.dependents.get(c.id)?.length', 'progress.focus.map((id) => id)']) assert.ok(violations(bad).length, bad);
  assert.ok(violations('ok.sort() // order-ok: a reason here').length === 0, 'a marked line is exempt');
  assert.ok(violations('const n = rr.pct;', TODAY_ONLY).length === 1);
});

test('G-ORDER the removed recommender stays removed; the views use the shared model', () => {
  assert.equal(L.recommendations, undefined);
  assert.match(src('canvas/layout.js'), /pathItems\(/); assert.match(src('canvas/layout.js'), /mapSpine\(/);
  assert.match(src('MapView.jsx'), /mapGrid\(/); assert.match(src('LadderView.jsx'), /ladderList\(/);
});

// ---------------------------------------------------------------- legacy sites still to migrate
export const PENDING = [
  { file: 'logic.js', needle: 'items.sort((a, b) => (a.phase - b.phase) || (KIND_RANK[a.kind]', batch: '5c', what: 'practicalItems orders projects and challenges by phase, kind, array order (feeds the line, the board and keyboard order)', remove: 'projectOrder and challengeOrder; no sort here' },
  { file: 'logic.js', needle: 'for (const list of projectsOf.values()) list.sort();', batch: '5c', what: 'a competency\'s "Applied in projects" in project id A-Z', remove: 'projects in projSeq order' },
  { file: 'logic.js', needle: "a project's prerequisites stay in array order until Batch 5c", batch: '5c', what: 'project prerequisites in "Needs X first" stay in array order', remove: 'ordered by projSeq.unlockOf and seq.indexOf, in needsFirst' },
  { file: 'ProjectDetail.jsx', needle: "ids: p.prereqs, done: (x) => satisfied(idx, progress, x)", batch: '5c', what: 'the project panel\'s "Required first" in array order', remove: 'reads needsFirst/projSeq order' },
  { file: 'ProjectsBoard.jsx', needle: "views.filter((v) => v.column === col && v.kind !== 'mini')", batch: '5c', what: 'board: majors in array order, then minis, inside each column', remove: 'projectOrder inside each column' },
  { file: 'projectsLayout.js', needle: "const minis = views.filter((v) => v.kind === 'mini' && v.phase === phase.id);", batch: '5c', what: 'the transit line places minis, majors, challenges by phase and array order', remove: 'stations follow projectOrder; layout and transit tests re-pinned, none weakened' },
  { file: 'canvas/layout.js', needle: 'const projects = only ? [] : idx.majors.filter((p) => p.phase === ph.id', batch: '5c', what: 'major projects on the Map spine sit at the end of their phase', remove: 'projects placed at their unlock slot (projSeq)' },
  { file: 'MapView.jsx', needle: 'const projects = idx.majors.filter((p) => p.phase === ph.id);', batch: '5c', what: 'the grid lists a phase\'s major projects in array order', remove: 'projects in projectOrder' },
];

test('G-PENDING every pending legacy site still exists (so the list cannot go stale) and names its batch and its removal condition', () => {
  for (const p of PENDING) {
    assert.ok(['5b', '5c'].includes(p.batch), p.needle);
    assert.ok(p.what && p.remove, `${p.file}: say what it is and when it goes`);
    assert.ok(src(p.file).includes(p.needle), `${p.file}: "${p.needle}" is gone: delete the entry (the site was migrated) or fix the text`);
  }
});

test('G-PENDING when MIGRATED says a batch is in, none of its pending entries may remain (5c: none at all)', () => {
  const done = new Set(T.MIGRATED);
  assert.ok(done.has('5a'));
  for (const p of PENDING) assert.ok(!done.has(p.batch), `${p.batch} is marked migrated but ${p.file} still lists: ${p.what}`);
  if (done.has('5c')) assert.deepEqual(PENDING, []);
});

// 5b review fix: the unordered groups must reach the real map, not only the layout function the unit tests call directly.
// The node tests have no DOM, so this checks the wiring in the source: ResourcesView passes memoised groups, ResourceMap
// accepts them and hands them to buildResourceLayout (and its memo), and the ids stay memoised so the map does not re-centre.
test('G-WIRING the Resources map receives the unordered groups and stable ids', () => {
  const view = src('ResourcesView.jsx');
  const map = src('canvas/ResourceMap.jsx');
  assert.match(view, /<ResourceMap\b[^>]*\bgroups=\{mapGroups\}/, 'ResourcesView must pass groups to ResourceMap');
  assert.match(view, /const mapGroups = useMemo\(/, 'the groups object must be memoised');
  assert.match(view, /const mapIds = useMemo\(/, 'the ids must be memoised, or the map redraws and re-centres every render');
  assert.match(map, /function Map\(\{[^}]*\bgroups\b[^}]*\}\)/, 'ResourceMap must accept groups');
  assert.match(map, /buildResourceLayout\(idx, \{ ids, groups \}\), \[idx, ids, groups, fontsV\]/, 'groups must reach the layout and its memo');
});
