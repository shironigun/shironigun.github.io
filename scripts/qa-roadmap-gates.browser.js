// Roadmap release gates, built-app check (Batch 8b, ruling B8-9). A console script, like qa-sweep.browser.js.
//
// HOW TO RUN (Claude does this; the numbers go in docs/roadmap-plan/batch-8/gates.md)
//   1. npm run build, then npx vite preview. Open http://localhost:4173/roadmap in the browser pane.
//      Set the width (1280 or 375) and the theme (light or dark) first. Use a profile where GitHub sync is not set up.
//   2. Paste this whole file into the console. It defines window.__gates and prints the steps.
//   3. Step 1: `__gates.begin('<build commit>')`. It saves the learner's roadmap* keys, seeds a clean onboarded
//      state and reloads (a reload ends the script).
//   4. Step 2: paste the file again, then `await __gates.runAll()`. It runs the six scenarios, the 15-click "follow
//      Next up" run and the RG-1 recovery check, and returns (and copies) one JSON array. Each item is
//      { scenario, actions: [...], expected, observed, pass } (the follow run also has `clicks`: the DOM figures after
//      each click). Results are kept in sessionStorage under "qa-roadmap-gates".
//      You can also run one: `await __gates.s1()` ... `s6()`, `follow15()`, `rg1()`.
//   5. Step 3: `__gates.finish()` puts the learner's roadmap* keys back and reloads. Reload any other open roadmap tab.
//   Repeat the three steps at 1280 and 375 px, light and dark (the record carries the width and theme).
//
// RG-1 and reloads: `rg1()` runs the app in a hidden same-origin frame, so a reload does not end the script and the
// recovery toast (shown for 4.5 s) is caught by a MutationObserver. If you prefer separate pastes, use
// `__gates.rg1Step('A')` (seeds an older schema 3 copy with a units shadow, then reloads), paste again and run
// `rg1Step('B')` (toast and storage after the first reload; the toast may already have expired, storage is the proof),
// reload, paste again and run `rg1Step('C')` (the ticks persist, no second toast).
//
// Selectors were written from the JSX, then run on the live built app by Claude (16 Dec 2026; 1280 and 375 px, light and
// dark). Corrected there: S1 reads the Resources row's Done button label; S4 counts Product as PM plus LD-01 to LD-03
// (pillar PM); S5 sweeps the whole canvas (React Flow draws only the nodes in view) and returns through Display, "the list
// layout" (Show navigator first at phone width). Every other selector passed on the live DOM as written. They use roles,
// aria-labels, data attributes and text; class names are matched only by their unhashed part ([class*="fCount"]) because
// CSS Modules hash them. Not exercised live: the rg1Step('A' to 'C') separate-paste route (rg1() was used). A selector
// that finds nothing makes that scenario report pass false with the reason in `observed.problems`; it never throws out
// of runAll.
(() => {
  const SS = 'qa-roadmap-gates';
  const store = JSON.parse(sessionStorage.getItem(SS) || '{}');
  store.results ||= [];
  const persist = () => sessionStorage.setItem(SS, JSON.stringify(store));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const q = (sel, root = document) => root.querySelector(sel);
  const qa = (sel, root = document) => [...root.querySelectorAll(sel)];
  const txt = (el) => (el?.textContent || '').replace(/\s+/g, ' ').trim();
  const finishAnimations = () => { try { document.getAnimations().forEach((a) => a.finish()); } catch { /* old browser */ } };
  const settle = async (ms = 120) => { await sleep(ms); finishAnimations(); await sleep(30); };
  async function until(fn, timeout = 4000, step = 50) {
    const t0 = Date.now();
    for (;;) { const v = fn(); if (v) return v; if (Date.now() - t0 > timeout) return null; await sleep(step); }
  }
  const KEY = 'roadmap-progress';
  const SHADOW = 'roadmap-progress:units';
  const roadmapKeys = () => Object.keys(localStorage).filter((k) => k.startsWith('roadmap'));
  const readState = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; } };
  const panel = () => q('[aria-labelledby="detail-title"]');
  const env = () => ({
    commit: store.commit || null, browser: navigator.userAgent, width: innerWidth, height: innerHeight, dpr: devicePixelRatio,
    theme: document.documentElement.dataset.theme || 'light', url: location.href,
  });

  // ---------------------------------------------------------------- reading the screens
  const header = () => { const m = /(\d+) of (\d+) competencies demonstrated/.exec(q('[title*="competencies demonstrated"]')?.getAttribute('title') || ''); return m ? { demonstrated: +m[1], total: +m[2] } : null; };
  const tile = (name, re) => { const t = txt(q(`section[aria-label="${name}"]`)); const m = re.exec(t); return m ? +m[1] : null; };
  function today() {
    if (!q('[aria-labelledby="t-next"]')) return null;
    return {
      learnComplete: tile('Learn complete', /Learn complete\s*(\d+)\s*\//),
      demonstrated: tile('Demonstrated', /Demonstrated\s*(\d+)\s*\//),
      validated: tile('Validated', /Validated\s*(\d+)\s* of/),
      funnel: qa('[class*="fCount"]').map((e) => +txt(e)),
      matrixDemonstrated: qa('[aria-label*=" demonstrated, "]').reduce((n, e) => n + (+(/phase \d+: (\d+) of \d+ demonstrated/.exec(e.getAttribute('aria-label')) || [0, 0])[1]), 0),
    };
  }
  const nextUpCard = () => {
    const sec = q('[aria-labelledby="t-next"]');
    const first = sec && q('button[class*="rowMain"]', sec);
    return first ? { title: txt(q('[class*="rowTitle"]', first)), meta: txt(first), anyOrder: /Any order/.test(txt(sec)) } : null;
  };
  const toast = () => txt(q('[role="status"]'));
  const figures = () => ({ header: header(), today: today(), toast: toast(), view: q('[aria-labelledby="t-next"]') ? 'today' : q('[id^="grid-phase-"]') ? 'map-grid' : 'other' });

  async function nav(params = {}) {
    const u = new URLSearchParams(params).toString();
    history.pushState({}, '', `/roadmap${u ? `?${u}` : ''}`);
    dispatchEvent(new PopStateEvent('popstate'));
    await settle(200);
  }
  const clickTab = async (name) => { const t = qa('[role="tab"]', panel() || document).find((x) => txt(x).startsWith(name)); if (t) { t.click(); await settle(); } return Boolean(t); };
  const counts = (s) => { const m = /(\d+)\s*(?:\/|of)\s*(\d+)/.exec(s || ''); return m ? [+m[1], +m[2]] : null; };
  const boxes = (root = document) => qa('input[type="checkbox"][aria-label^="Mark "]', root);
  const setText = (el, value) => { const set = Object.getOwnPropertyDescriptor(el.constructor.prototype, 'value').set; set.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); };
  const stepTracker = () => qa('ol[aria-label$="steps done"] li', panel() || document).map((li) => txt(li).replace(/^[✓\d]\s*/, ''));
  async function openPanel(kind, id, tab) {
    await nav({ [kind]: id });
    const ok = await until(() => panel() && txt(q('#detail-title')), 4000);
    if (tab) await clickTab(tab);
    return Boolean(ok);
  }

  const record = (scenario, actions, expected, observed, pass) => {
    const r = { scenario, env: env(), actions, expected, observed, pass: Boolean(pass) };
    store.results = store.results.filter((x) => x.scenario !== scenario).concat([r]); persist();
    return r;
  };
  const guarded = (scenario, fn) => async () => {
    const actions = []; const observed = { problems: [] };
    try { return await fn(actions, observed); } catch (e) { observed.problems.push(`exception: ${e.message}`); return record(scenario, actions, null, observed, false); }
  };

  // ---------------------------------------------------------------- seeding and cleanup
  const SEED = {
    schema: 4, comps: { 'AI-31': { status: 'demonstrated', exercise: true, evidence: 'seeded', criteria: {}, notes: '', validatedBy: '', learned: false } }, // done early: a held competency
    units: {}, resources: {}, topics: {}, projects: {}, focus: [], sessions: [],
    prefs: { layout: 'grid', resView: 'table', helpSeen: true }, meta: { onboarded: true, weeklyHours: 15 },
  };
  function begin(commit) {
    store.commit = commit || null;
    if (!store.saved) { store.saved = Object.fromEntries(roadmapKeys().map((k) => [k, localStorage.getItem(k)])); }
    roadmapKeys().forEach((k) => localStorage.removeItem(k)); // also removes any GitHub sync setting, so nothing is pushed
    localStorage.setItem(KEY, JSON.stringify(SEED));
    store.results = []; persist();
    console.log('Seeded. Reloading: paste the script again and run: await __gates.runAll()');
    location.reload();
  }
  function finish() {
    roadmapKeys().forEach((k) => localStorage.removeItem(k));
    for (const [k, v] of Object.entries(store.saved || {})) if (v !== null) localStorage.setItem(k, v);
    const out = JSON.stringify(store.results, null, 2);
    delete store.saved; persist();
    console.log('Learner keys restored. Reloading. Results are still in sessionStorage["qa-roadmap-gates"].');
    location.reload();
    return out;
  }

  // ---------------------------------------------------------------- scenarios
  // 1. tick a shared unit, and every view updates. zp-agent-tool-call#full-tool-call is PRACTISE in AI-24 and SF-08.
  const s1 = guarded('1 tick a shared unit, every view updates', async (actions, o) => {
    const comps = ['AI-24', 'SF-08'];
    const learnCount = async (c, label) => { await openPanel('c', c, 'Learn'); const t = qa('[role="tab"]', panel()).find((x) => txt(x).startsWith('Learn')); return { label, count: counts(txt(t)), box: boxes(panel()).find((b) => b.getAttribute('aria-label').includes(label)) }; };
    if (!(await openPanel('r', 'zp-agent-tool-call'))) o.problems.push('the resource panel did not open');
    const li = qa('li', panel()).find((l) => l.querySelector('input[type="checkbox"]') && /AI-24/.test(txt(l)) && /SF-08/.test(txt(l)));
    if (!li) { o.problems.push('no section row lists both AI-24 and SF-08'); return record('1 tick a shared unit, every view updates', actions, null, o, false); }
    const box = li.querySelector('input[type="checkbox"]');
    const label = /^Mark (.*) completed$/.exec(box.getAttribute('aria-label'))[1];
    const sectionsBefore = counts(txt(qa('h3', panel()).find((h) => /Sections/.test(txt(h)))));
    o.before = { header: (await nav({}), header()), today: today(), resource: { checked: box.checked, sections: sectionsBefore }, comps: {} };
    for (const c of comps) { const r = await learnCount(c, label); o.before.comps[c] = { checked: r.box?.checked ?? null, learn: r.count }; }
    await openPanel('r', 'zp-agent-tool-call');
    const again = qa('li', panel()).find((l) => /AI-24/.test(txt(l)) && /SF-08/.test(txt(l)) && l.querySelector('input'));
    again.querySelector('input').click(); actions.push('tick the shared section in the resource panel'); await settle();
    o.after = { resource: { checked: again.querySelector('input').checked, sections: counts(txt(qa('h3', panel()).find((h) => /Sections/.test(txt(h))))), toast: toast() }, comps: {} };
    for (const c of comps) { const r = await learnCount(c, label); o.after.comps[c] = { checked: r.box?.checked ?? null, learn: r.count }; actions.push(`open ${c}, Learn tab`); }
    await nav({}); o.after.header = header(); o.after.today = today();
    // the Resources table: the row for this resource now reads one more section done
    await nav({ view: 'resources' }); await settle(300);
    // checked against the live DOM (16 Dec 2026): a table row whose Done cell is a button labelled "<title>: N of M done, ..."
    const row = qa('tr').find((e) => /Agent Calls a Tool/.test(txt(e)));
    const doneLabel = row && qa('button[aria-label]', row).map((b) => b.getAttribute('aria-label')).find((l) => /: \d+ of \d+ done/.test(l));
    o.after.resourcesTable = doneLabel ? /: (\d+) of (\d+) done/.exec(doneLabel).slice(1, 3).map(Number) : null;
    if (!o.after.resourcesTable) o.problems.push('the Resources table row for the resource was not found');
    const expected = { resourceChecked: true, bothCompsChecked: true, learnCountsUpByOne: true, headerUnchanged: true, todayUnchanged: true, tableCountUp: true };
    const up = (a, b) => a && b && b[0] === a[0] + 1 && a[1] === b[1];
    const observed = { resourceChecked: o.after.resource.checked === true && o.before.resource.checked === false, bothCompsChecked: comps.every((c) => o.after.comps[c].checked === true && o.before.comps[c].checked === false), learnCountsUpByOne: comps.every((c) => up(o.before.comps[c].learn, o.after.comps[c].learn)) && up(o.before.resource.sections, o.after.resource.sections), headerUnchanged: o.before.header?.demonstrated === o.after.header?.demonstrated, todayUnchanged: JSON.stringify(o.before.today) === JSON.stringify(o.after.today), tableCountUp: o.after.resourcesTable ? o.after.resourcesTable[0] === (o.before.resource.sections?.[0] || 0) + 1 : null };
    return record('1 tick a shared unit, every view updates', actions, expected, { ...o, ...observed }, Object.entries(expected).every(([k, v]) => observed[k] === v) && !o.problems.length); // one unit of four completes no Learn step, so Today stays as it was
  });

  // 2. tick one section ("FAQ" in the audit is an example: no real resource has a faq section), and the siblings stay open.
  const s2 = guarded('2 tick one section, the others stay open', async (actions, o) => {
    if (!(await openPanel('r', 'seeing-theory'))) o.problems.push('the resource panel did not open');
    const list = () => boxes(panel());
    const before = list().map((b) => b.checked);
    if (list().length < 3) o.problems.push('fewer than 3 sections found');
    const target = list().find((b) => !b.checked); target.click(); actions.push(`tick "${target.getAttribute('aria-label')}"`); await settle();
    const after = list().map((b) => b.checked);
    const idx = list().indexOf(target);
    o.sections = { before, after, ticked: idx, toast: toast(), summary: txt(qa('h3', panel()).find((h) => /Sections/.test(txt(h)))) };
    const expected = { onlyTheTickedSectionChanged: true, siblingsOpen: after.filter((x, i) => i !== idx && x).length === before.filter((x, i) => i !== idx && x).length, resourceNotDone: !/(\d+) of \1 done/.test(o.sections.summary) };
    const observed = { onlyTheTickedSectionChanged: after[idx] === true && after.filter((x, i) => i !== idx).every((x, i) => x === before.filter((y, k) => k !== idx)[i]), siblingsOpen: expected.siblingsOpen, resourceNotDone: expected.resourceNotDone };
    return record('2 tick one section, the others stay open', actions, { onlyTheTickedSectionChanged: true, siblingsOpen: true, resourceNotDone: true }, { ...o, ...observed }, Object.values(observed).every(Boolean) && !o.problems.length);
  });

  // 3. finish every unit of one competency and skip the exercise: Learn is done, Demonstrated is not.
  const s3 = guarded('3 all units done, exercise skipped: Learn done, Demonstrated not', async (actions, o) => {
    await nav({}); o.before = { header: header(), today: today() };
    if (!(await openPanel('c', 'SF-01', 'Learn'))) o.problems.push('the SF-01 panel did not open');
    const groups = qa('section', panel()).filter((s) => /(Start here|Practise) · counts for the Learn step/.test(txt(q('h3', s))));
    const counted = groups.flatMap((g) => boxes(g));
    if (!counted.length) o.problems.push('no Start here or Practise units found');
    for (const b of counted) if (!b.checked) { b.click(); actions.push(`tick "${b.getAttribute('aria-label')}"`); await settle(80); }
    o.steps = stepTracker(); o.countedUnits = counted.length; o.allTicked = boxes(panel()).filter((b) => counted.includes(b)).every((b) => b.checked);
    await nav({}); o.after = { header: header(), today: today() };
    const learnDone = /Learn: done/.test(o.steps.join(' | ')); const demoNotDone = /Demonstrated: to do/.test(o.steps.join(' | ')); const exerciseTodo = /Exercise: to do/.test(o.steps.join(' | '));
    const observed = { learnDone, exerciseTodo, demonstratedTodo: demoNotDone, headerUnchanged: o.before.header?.demonstrated === o.after.header?.demonstrated, learnTileUp: o.after.today && o.before.today ? o.after.today.learnComplete === o.before.today.learnComplete + 1 : null, demonstratedTileUnchanged: o.after.today?.demonstrated === o.before.today?.demonstrated };
    return record('3 all units done, exercise skipped: Learn done, Demonstrated not', actions, { learnDone: true, exerciseTodo: true, demonstratedTodo: true, headerUnchanged: true, learnTileUp: true, demonstratedTileUnchanged: true }, { ...o, ...observed }, Object.values(observed).every((v) => v === true) && !o.problems.length);
  });

  // 4. filter to one pillar, and the order is unchanged.
  const nodeRe = /^([A-Z]{2}-\d{2}) .*?\. (Locked: prerequisites not met|Ready to start|In progress|Demonstrated|Done — waiting on prerequisites)\./;
  const nodes = () => qa('button[aria-label]').map((b) => ({ b, m: nodeRe.exec(b.getAttribute('aria-label')) })).filter((x) => x.m).map((x) => ({ id: x.m[1], state: x.m[2], top: x.b.getBoundingClientRect().top }));
  const layoutToggle = (name) => qa('[role="group"][aria-label="Layout"] button').find((b) => txt(b) === name);
  const s4 = guarded('4 filter to one pillar, the order is unchanged', async (actions, o) => {
    await nav({ view: 'map' });
    if (!(await until(() => nodes().length > 50, 5000))) { if (layoutToggle('Grid')) { layoutToggle('Grid').click(); await settle(300); } }
    const isProduct = (id) => id.startsWith('PM-') || id.startsWith('LD-'); // LD-01..03 carry pillar "PM" (ladder.json)
    const before = nodes().map((n) => n.id); const pmBefore = before.filter(isProduct);
    const btn = qa('fieldset button[aria-pressed]').find((b) => txt(b) === 'Product');
    if (!btn) { o.problems.push('no Product pillar toggle'); return record('4 filter to one pillar, the order is unchanged', actions, null, o, false); }
    btn.click(); actions.push('press the Product pillar filter'); await settle(250);
    const after = nodes().map((n) => n.id);
    o.counts = { before: before.length, pmBefore: pmBefore.length, after: after.length };
    const observed = { sameOrderForTheFilteredPillar: JSON.stringify(after) === JSON.stringify(pmBefore), onlyThatPillarShown: after.length === pmBefore.length && after.every(isProduct), filterReachedTheDom: after.length < before.length };
    btn.click(); await settle(250); // filter off again, so later scenarios start from the whole map
    return record('4 filter to one pillar, the order is unchanged', actions, { sameOrderForTheFilteredPillar: true, onlyThatPillarShown: true, filterReachedTheDom: true }, { ...o, ...observed }, Object.values(observed).every(Boolean) && !o.problems.length);
  });

  // 5. switch Map layouts: order, status and exceptions match. React Flow draws only the nodes in view, so the canvas is swept from top to
  // bottom at the "Whole roadmap" zoom and every competency is read with its flow position (checked against the live DOM, 16 Dec 2026).
  const canvasSweep = async () => {
    const pane = q('.react-flow__pane'); const vp = q('.react-flow__viewport'); if (!pane || !vp) return null;
    const fire = (type, x, y) => pane.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, buttons: 1, button: 0, view: window }));
    const cx = Math.round(innerWidth * 0.7); const cy = Math.round(innerHeight / 2); const d = Math.round(innerHeight * 0.4);
    const drag = async (dy) => { fire('mousedown', cx, cy); for (let s = 1; s <= 10; s += 1) fire('mousemove', cx, cy + (dy * s) / 10); fire('mouseup', cx, cy + dy); await sleep(200); };
    const seen = new Map();
    const collect = () => qa('.react-flow__node').forEach((n) => { const m = nodeRe.exec(q('button[aria-label]', n)?.getAttribute('aria-label') || ''); const t = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(n.style.transform); if (m && t && !seen.has(m[1])) seen.set(m[1], { id: m[1], state: m[2], y: +t[2] }); });
    for (let still = 0, k = 0; k < 80 && still < 4; k += 1) { const b = vp.style.transform; await drag(d); still = vp.style.transform === b ? still + 1 : 0; } // to the top
    collect();
    for (let still = 0, k = 0; k < 160 && still < 4; k += 1) { const b = vp.style.transform; await drag(-d); collect(); still = vp.style.transform === b ? still + 1 : 0; } // down to the end
    return [...seen.values()];
  };
  const s5 = guarded('5 switch Map layouts: order, status and exceptions match', async (actions, o) => {
    await nav({ view: 'map' });
    const clearFilter = qa('button').find((b) => txt(b) === 'Clear filters'); if (clearFilter) { clearFilter.click(); await settle(); }
    if (!(await until(() => nodes().length > 50, 5000))) { layoutToggle('Grid')?.click(); await settle(300); }
    const grid = nodes(); // DOM order: phase by phase, pillar by pillar, in sequence order
    layoutToggle('Canvas')?.click(); actions.push('Layout: Canvas'); await settle(800);
    qa('button').find((b) => txt(b) === 'Whole roadmap')?.click(); actions.push('Whole roadmap'); await settle(1200);
    const canvas = (await canvasSweep()) || []; actions.push('pan the canvas from top to bottom, reading every competency');
    if (!canvas.length) o.problems.push('no competency nodes in the canvas layout');
    const pillarOf = (id) => (id.startsWith('LD-') ? 'PM' : id.slice(0, 2));
    const byId = new Map(canvas.map((n) => [n.id, n]));
    const stateDiff = grid.filter((n) => byId.get(n.id)?.state !== n.state).map((n) => `${n.id}: ${n.state} vs ${byId.get(n.id)?.state}`);
    const orderDiff = ['SF', 'PM', 'AI', 'EV', 'GV'].filter((p) => JSON.stringify(grid.filter((n) => pillarOf(n.id) === p).map((n) => n.id)) !== JSON.stringify(canvas.filter((n) => pillarOf(n.id) === p).sort((a, b) => a.y - b.y).map((n) => n.id)));
    const exceptions = (list) => ({ locked: list.filter((n) => /^Locked/.test(n.state)).length, held: list.filter((n) => /^Done/.test(n.state)).length });
    o.compared = { gridNodes: grid.length, canvasNodes: canvas.length, stateDiff, orderDiff, exceptionsGrid: exceptions(grid), exceptionsCanvas: exceptions(canvas) };
    // back to the grid: the "list layout" link sits in the canvas sidebar's Display section, which starts closed
    const link = () => qa('button, a').find((b) => txt(b) === 'the list layout');
    if (!link()) { const nav = q('button[aria-label="Show navigator"]'); if (nav && nav.getAttribute('aria-expanded') !== 'true') { nav.click(); actions.push('Show navigator (phone width)'); await settle(400); } } // at phone width the sidebar is a drawer
    if (!link()) { qa('button, summary').filter((b) => b.getClientRects().length).find((b) => txt(b) === 'Display')?.click(); await settle(); }
    const back = link();
    if (back) { back.click(); actions.push('Display: the list layout'); await settle(600); } else o.problems.push('no "the list layout" link in the canvas sidebar');
    const grid2 = nodes(); const sameAgain = grid2.length === grid.length && grid2.every((n, i) => n.id === grid[i].id && n.state === grid[i].state);
    const observed = { allCompared: grid.length > 0 && canvas.length === grid.length, stateEqual: stateDiff.length === 0, orderEqual: orderDiff.length === 0, exceptionsEqual: JSON.stringify(o.compared.exceptionsGrid) === JSON.stringify(o.compared.exceptionsCanvas), gridUnchangedAfterBack: back ? sameAgain : null };
    return record('5 switch Map layouts: order, status and exceptions match', actions, { allCompared: true, stateEqual: true, orderEqual: true, exceptionsEqual: true, gridUnchangedAfterBack: true }, { ...o, ...observed }, Object.entries(observed).every(([, v]) => v === true) && !o.problems.length);
  });

  // 6. import an old backup (schema 3, a whole-resource tick on a sectioned resource): the tick is not spread across sections.
  const s6 = guarded('6 import an old backup: whole-resource ticks are not spread', async (actions, o) => {
    await nav({});
    const old = { schema: 3, exported: '2026-01-01T00:00:00.000Z', comps: {}, resources: { 'seeing-theory': true }, topics: {}, projects: {}, focus: [], sessions: [], prefs: { layout: 'grid', resView: 'table', helpSeen: true }, meta: { onboarded: true, weeklyHours: 15 }, ladder: { target: null, show: {} } };
    qa('button[aria-label^="Backup"]')[0]?.click(); await settle();
    const input = q('input[type="file"]');
    if (!input) { o.problems.push('no file input'); return record('6 import an old backup: whole-resource ticks are not spread', actions, null, o, false); }
    const dt = new DataTransfer(); dt.items.add(new File([JSON.stringify(old)], 'old-backup.json', { type: 'application/json' }));
    input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); actions.push('choose an old (schema 3) backup file');
    const dlg = await until(() => q('[role="alertdialog"]'), 4000);
    o.dialog = txt(dlg);
    const ok = dlg && qa('button', dlg).find((b) => txt(b) === 'Restore backup');
    if (!ok) { o.problems.push('no Restore backup button'); return record('6 import an old backup: whole-resource ticks are not spread', actions, null, o, false); }
    ok.click(); actions.push('Restore backup'); await settle(300);
    const st = readState();
    await openPanel('r', 'seeing-theory');
    const checked = boxes(panel()).filter((b) => b.checked).length; const total = boxes(panel()).length;
    o.stored = { resources: st?.resources, unitKeysForTheResource: Object.keys(st?.units || {}).filter((k) => k.startsWith('seeing-theory#')) };
    o.note = txt(qa('[role="note"]', panel()).find((n) => /whole resource/.test(txt(n))));
    const observed = { noSectionTicked: total >= 3 && checked === 0, legacyTickKeptNotSpread: st?.resources?.['seeing-theory'] === true && o.stored.unitKeysForTheResource.length === 0, learnerToldAboutIt: /does not complete any section/.test(o.note), headerStillZero: header()?.demonstrated === 0 };
    return record('6 import an old backup: whole-resource ticks are not spread', actions, { noSectionTicked: true, legacyTickKeptNotSpread: true, learnerToldAboutIt: true, headerStillZero: true }, { ...o, sections: { checked, total }, ...observed }, Object.values(observed).every(Boolean) && !o.problems.length);
  });

  // Follow Next up for 15 real actions, recording the DOM figures after each.
  const follow15 = guarded('follow Next up for 15 clicks', async (actions, o) => {
    o.clicks = [];
    await nav({});
    for (let n = 1; n <= 15; n += 1) {
      if (!q('[aria-labelledby="t-next"]')) await nav({});
      const card = nextUpCard();
      if (!card) { o.problems.push(`click ${n}: no Next up card`); break; }
      const btn = q('[aria-labelledby="t-next"] button[class*="rowMain"]');
      const wasOpen = panel() && txt(q('#detail-title')).includes(card.title);
      if (!wasOpen) { btn.click(); await until(() => panel() && txt(q('#detail-title')).includes(card.title), 3000); await settle(); }
      const p = panel(); const step = +(q('[data-step]', p)?.getAttribute('data-step') ?? -1);
      let did = null;
      if (step === 0) { await clickTab('Learn'); const groups = qa('section', p).filter((s) => /(Start here|Practise) · counts for the Learn step/.test(txt(q('h3', s)))); const b = groups.flatMap((g) => boxes(g)).find((x) => !x.checked); if (b) { b.click(); did = `tick unit: ${b.getAttribute('aria-label')}`; } }
      else if (step === 1) { await clickTab('Prove it'); const b = qa('label', p).find((l) => /I have completed the exercise/.test(txt(l)))?.querySelector('input'); if (b && !b.checked) { b.click(); did = 'tick the exercise'; } }
      else if (step === 2) { await clickTab('Prove it'); const b = qa('ul[class*="checklist"] input[type="checkbox"]', p).find((x) => !x.checked); if (b) { b.click(); did = 'tick a criterion'; } }
      else if (step === 3) { await clickTab('Prove it'); const ta = q('textarea[placeholder^="Repository"]', p); if (ta) { setText(ta, `https://example.test/evidence-${n}`); did = 'type an evidence link'; } }
      else if (step === 4) { const b = qa('button', p).find((x) => txt(x) === 'Mark as Demonstrated' && !x.disabled); if (b) { b.click(); did = 'Mark as Demonstrated'; } }
      if (!did) { o.problems.push(`click ${n}: nothing to do at step ${step} for "${card.title}"`); break; }
      await settle(200);
      const f = figures();
      o.clicks.push({ n, competency: card.title, step, nextUpAnyOrder: card.anyOrder, did, header: f.header, today: f.today, toast: f.toast, nextUpAfter: nextUpCard()?.title ?? null });
      actions.push(`${n}. ${card.title}: ${did}`);
    }
    const hs = o.clicks.map((c) => c.header?.demonstrated); const funnels = o.clicks.map((c) => c.today?.funnel).filter(Boolean);
    const observed = {
      fifteenClicks: o.clicks.length === 15,
      headerNeverFalls: hs.every((v, i) => i === 0 || v >= hs[i - 1]),
      demonstratedOnlyOnDemonstrate: o.clicks.every((c, i) => i === 0 || c.header.demonstrated === o.clicks[i - 1].header.demonstrated || c.did === 'Mark as Demonstrated'),
      funnelNonIncreasing: funnels.every((f) => f.slice(1).every((v, i) => v <= f[i])),
      tilesAgreeWithHeader: o.clicks.every((c) => c.today && c.today.demonstrated === c.header.demonstrated && c.today.funnel[4] === c.header.demonstrated && c.today.matrixDemonstrated === c.header.demonstrated),
    };
    return record('follow Next up for 15 clicks', actions, { fifteenClicks: true, headerNeverFalls: true, demonstratedOnlyOnDemonstrate: true, funnelNonIncreasing: true, tilesAgreeWithHeader: true }, { ...o, ...observed }, Object.values(observed).every(Boolean) && !o.problems.length);
  });

  // RG-1 recovery: an older copy (schema 3, no units) with a units shadow; reload; the toast appears once and the ticks persist after a second reload.
  const UNITS = { 'seeing-theory#sampling-and-clt': true, 'zp-agent-tool-call#full-tool-call': true };
  const olderCopy = () => ({ ...SEED, schema: 3, comps: {}, units: undefined });
  const seedOlder = () => { localStorage.setItem(KEY, JSON.stringify(olderCopy())); localStorage.setItem(SHADOW, JSON.stringify({ units: UNITS, reset: { resets: [], undone: [] }, savedAt: new Date().toISOString() })); };
  const RECOVERED = /An older version of the roadmap saved your progress/;
  function frameApp() {
    return new Promise((resolve) => {
      const f = document.createElement('iframe');
      f.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;opacity:0.01;pointer-events:none;border:0;z-index:-1';
      const seen = new Set();
      const scan = () => { try { qa('[role="status"] > div', f.contentDocument).forEach((el) => { if (RECOVERED.test(txt(el))) seen.add(el); }); } catch { /* not ready */ } };
      f.addEventListener('load', () => { scan(); new f.contentWindow.MutationObserver(scan).observe(f.contentDocument.documentElement, { childList: true, subtree: true }); resolve({ f, seen }); });
      f.src = '/roadmap'; document.body.appendChild(f);
    });
  }
  const rg1 = guarded('RG-1 recovery in the built app', async (actions, o) => {
    seedOlder(); actions.push('write an older schema 3 copy with no units, plus the units shadow');
    const run = await frameApp(); actions.push('load the app in a frame');
    await sleep(2500); finishAnimations();
    const afterFirst = readState();
    o.firstLoad = { toastsSeen: run.seen.size, schema: afterFirst?.schema, units: Object.keys(afterFirst?.units || {}).sort(), shadow: Object.keys(JSON.parse(localStorage.getItem(SHADOW) || '{}').units || {}).sort() };
    run.f.remove();
    const run2 = await frameApp(); actions.push('reload (a fresh frame)');
    await sleep(2500);
    const afterSecond = readState();
    o.secondLoad = { toastsSeen: run2.seen.size, schema: afterSecond?.schema, units: Object.keys(afterSecond?.units || {}).sort() };
    run2.f.remove();
    const want = Object.keys(UNITS).sort();
    const observed = { toastOnce: o.firstLoad.toastsSeen === 1, repairedToSchema4: o.firstLoad.schema === 4, ticksKept: JSON.stringify(o.firstLoad.units) === JSON.stringify(want), ticksPersistAfterSecondReload: JSON.stringify(o.secondLoad.units) === JSON.stringify(want), noSecondToast: o.secondLoad.toastsSeen === 0 };
    return record('RG-1 recovery in the built app', actions, { toastOnce: true, repairedToSchema4: true, ticksKept: true, ticksPersistAfterSecondReload: true, noSecondToast: true }, { ...o, ...observed }, Object.values(observed).every(Boolean) && !o.problems.length);
  });
  // The same check as separate pastes (a reload ends the script). The toast lasts 4.5 s: step B reads it only if you are quick; storage is the proof.
  async function rg1Step(which) {
    if (which === 'A') { seedOlder(); store.rg1 = {}; persist(); location.reload(); return null; }
    const st = readState(); const units = Object.keys(st?.units || {}).sort(); const want = Object.keys(UNITS).sort();
    store.rg1 ||= {};
    if (which === 'B') {
      store.rg1.b = { schema: st?.schema, units, toastNow: RECOVERED.test(toast()) };
      persist(); return record('RG-1 recovery, step B (after the first reload)', ['older copy seeded', 'reload'], { schema: 4, units: want }, store.rg1.b, store.rg1.b.schema === 4 && JSON.stringify(units) === JSON.stringify(want));
    }
    store.rg1.c = { schema: st?.schema, units, toastNow: RECOVERED.test(toast()) };
    persist(); return record('RG-1 recovery, step C (after the second reload)', ['reload again'], { schema: 4, units: want, toast: false }, store.rg1.c, store.rg1.c.schema === 4 && JSON.stringify(units) === JSON.stringify(want) && !store.rg1.c.toastNow);
  }

  async function runAll() {
    for (const fn of [s1, s2, s3, s4, s5, s6, follow15, rg1]) { const r = await fn(); console.log(r.pass ? 'PASS' : 'FAIL', r.scenario); }
    const out = JSON.stringify(store.results, null, 2);
    try { copy(out); } catch { /* copy() exists only in devtools */ }
    console.log(out);
    return store.results;
  }

  window.__gates = { begin, finish, runAll, s1, s2, s3, s4, s5, s6, follow15, rg1, rg1Step, results: () => store.results, env };
  console.log('__gates ready. Step 1: __gates.begin("<build commit>")   Step 2 (after the reload, paste again): await __gates.runAll()   Step 3: __gates.finish()');
})();
