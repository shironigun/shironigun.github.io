// Places a roadmap path on an infinite canvas, roadmap.sh style:
//   phase milestone > section hub (a pillar in the combined path, a skill group in a pillar path)
//   > competency card > topic tree (up to three levels of topics, skills, tools and standards).
// Every node is sized to its text: nothing is truncated. Subtrees are laid out as tidy trees
// that grow outward from the spine, each parent centred on its children.

import { mapProjects, mapSpine, pathItems, spineSide } from '../tabModel';
import { textWidth, tagWidth, lineCount } from './measure';

export const SIZES = { comp: 320, milestone: 680, project: 600 };
const HUB_GAP = 72;        // hub edge to competency card
const LEVEL_GAP = 56;      // between tree levels
const ROW = 44;            // vertical slot per topic row (node 34 + gap 10)
const NODE_H = 34;
const STACK = 40;          // between competency blocks
const STAGGER = 56;        // a card sits at least this far below the previous card in the sequence, even on the other side
const BLOCK = 96;          // between sections
const PHASE_GAP = 180;
const MILESTONE_H = 150;
const HUB_H = 48;
const HUB_AFTER = 40;     // station bottom to its continuation hub
const PROJECT_H = 92;
const TOPIC_GAP = 14;      // between main topics
const CHIP_LINK = 40;      // main topic to its sub-topic box
const BOX_W = 560;
const CHIP_H = 28;
const CHIP_GAP = 6;
const BOX_PAD = 10;

const SLACK = 6;           // safety margin on measured text
const CHIP_LINE = 17;

// Pack sub-topic chips into rows inside a fixed-width box. Chips are sized to their measured
// text; a chip too long for the box wraps onto more lines and grows taller, never truncates.
function packChips(items) {
  const inner = BOX_W - BOX_PAD * 2 - 2;
  const rowsH = [];
  let line = 0;
  let rowH = 0;
  const out = items.map((it) => {
    const size = it.depth === 3 ? 12.5 : 13;
    const tag = tagWidth(it.type);
    const chrome = 20 + (tag ? tag + 6 : 0) + SLACK;
    let w = textWidth(it.t, size, 500) + chrome;
    let h = CHIP_H;
    if (w > inner) {
      const lines = lineCount(it.t, inner - chrome, size, 500);
      w = inner;
      h = Math.max(CHIP_H, lines * CHIP_LINE + 11);
    }
    if (line && line + CHIP_GAP + w > inner) { rowsH.push(rowH); line = 0; rowH = 0; }
    line += (line ? CHIP_GAP : 0) + w;
    rowH = Math.max(rowH, h);
    return { ...it, w, h };
  });
  rowsH.push(rowH);
  const h = BOX_PAD * 2 + 2 + rowsH.reduce((a, b) => a + b, 0) + (rowsH.length - 1) * CHIP_GAP;
  return { items: out, w: BOX_W, h };
}

// Main topic node: 12px padding each side, 1px borders, type tag + 8px gap, room for the done tick.
export const topicNodeWidth = (n, { weight = 600, size = 14 } = {}) => {
  const tag = n.type && n.type !== 'concept' && n.type !== 'group' ? tagWidth(n.type) + 8 : 0;
  return Math.max(120, textWidth(n.t, size, weight) + 26 + tag + 20 + SLACK);
};
// Section hub: display type, padding 18 + 14, the done/total count and gaps.
export const hubWidth = (name) => Math.max(240, textWidth(name, 16, 600, { display: true }) + 32 + 56 + 24 + SLACK * 2);
// Competency card: the title wraps in the card (320 minus padding and the status ring).
// Phase milestone: borders, padding, the badge row, the name and the focus line, wrapped to the card width.
export function milestoneHeight(ph, w) {
  const inner = w - 50;
  return Math.max(MILESTONE_H, Math.ceil(5 + 40 + 21 + 6 + lineCount(ph.name, inner, 30, 700) * 35 + 6 + (ph.focus ? lineCount(ph.focus, inner, 14, 400) * 21 : 0) + SLACK));
}
export function compHeight(c, inline) {
  const lines = lineCount(c.title, SIZES.comp - 32 - 30, 16, 600);
  let h = 26 + lines * 22 + 12 + 18 + 14 + 10;
  if (inline && c.topics?.length) {
    // Pack the chips into rows the way flex-wrap does: 12px text, 6px padding each side, 1px border, 4px gap.
    const inner = SIZES.comp - 32;
    let rows = 1, x = 0;
    for (const t of c.topics) {
      const w = Math.min(inner, textWidth(t, 12, 400) + 14);
      if (x && x + 4 + w > inner) { rows++; x = w; } else x += (x ? 4 : 0) + w;
    }
    h += 8 + rows * 24;
  }
  return Math.round(h);
}

// Trim a topic tree to the chosen depth (detail: 0 none, 1 main topics, 3 every level).
const trim = (list, depth, max) => (depth > max ? [] : list.map((n) => ({ ...n, kids: trim(n.kids || [], depth + 1, max) })));
const rows = (n) => (n.kids?.length ? n.kids.reduce((a, k) => a + rows(k), 0) : 1);

// only: a set of competency ids to draw (a rung's map); projects are left out and end names the destination card.
export function buildLayout(idx, { path = 'all', detail = 1, pillars = [], narrow = false, currentPhase = 1, only = null, end = null }) {
  const maxDepth = detail;
  const inline = narrow && detail === 0; // phone at competency level: each card lists its topics as chips
  // A phone shows the same two-sided map as a wide screen (as roadmap.sh does), opened zoomed to fit the width;
  // at Competencies level each card lists its topics as chips; deeper levels draw the topic trees as on desktop.
  const W = { milestone: SIZES.milestone, project: SIZES.project };
  // The shared sequence (tabModel.pathItems), filtered, never re-sorted: the spine is its phases, and each phase its layer runs.
  const items = pathItems(idx, { path, pillars, only });
  const comps = items.map((i) => idx.byId.get(i.id));
  const spineOf = new Map(mapSpine(idx, items).map((p) => [p.phase, p.runs]));
  const nodes = [];
  const edges = [];
  const spine = [];
  const spinePhase = [];
  const phaseBounds = {};
  let y = 0;
  let maxReach = 600;
  const place = (n) => { nodes.push(n); return n; };

  // Lay out a competency's topics outward from x0, starting at yTop. dir: 1 right, -1 left.
  // Main topics form a column; each one's sub-topics (and their own items) wrap in a box beside it.
  // Returns the block height.
  const layTree = (c, list, x0, yTop, dir) => {
    if (!list.length) return 0;
    const colW = Math.max(...list.map(topicNodeWidth));
    let cy = yTop;
    for (const n of list) {
      const items = [];
      for (const k of n.kids || []) {
        items.push({ id: k.id, t: k.t, type: k.type, depth: 2 });
        for (const g of k.kids || []) items.push({ id: g.id, t: g.t, type: g.type, depth: 3 });
      }
      const box = items.length ? packChips(items) : null;
      const slot = Math.max(NODE_H, box ? box.h : 0);
      const w = topicNodeWidth(n);
      const nx = dir > 0 ? x0 : x0 - w;
      const ny = cy + (box ? Math.min(12, (slot - NODE_H) / 2) : 0);
      place({ id: n.id, type: 'tnode', position: { x: nx, y: ny }, data: { topic: n.id, comp: c.id, pillar: c.pillar, depth: 1, side: dir > 0 ? 'right' : 'left', w }, width: w, height: NODE_H });
      edges.push({
        id: `te-${n.id}`, source: c.id, target: n.id,
        sourceHandle: dir > 0 ? 'r' : 'l', targetHandle: dir > 0 ? 'l' : 'r',
        type: 'smoothstep', pathOptions: { borderRadius: 10 },
        className: `rm-tline rm-p-${c.pillar} rm-d1`, focusable: false, selectable: false, data: { comp: c.id },
      });
      if (box) {
        const bx = dir > 0 ? x0 + colW + CHIP_LINK : x0 - colW - CHIP_LINK - box.w;
        const id = `box-${n.id}`;
        place({ id, type: 'tcluster', position: { x: bx, y: cy }, data: { items: box.items, comp: c.id, pillar: c.pillar, side: dir > 0 ? 'right' : 'left', w: box.w, h: box.h, parent: n.id }, width: box.w, height: box.h });
        edges.push({
          id: `tb-${n.id}`, source: n.id, target: id,
          sourceHandle: dir > 0 ? 'r' : 'l', targetHandle: dir > 0 ? 'l' : 'r',
          type: 'smoothstep', pathOptions: { borderRadius: 8 },
          className: `rm-tline rm-p-${c.pillar} rm-d2`, focusable: false, selectable: false, data: { comp: c.id },
        });
        maxReach = Math.max(maxReach, Math.abs(x0) + colW + CHIP_LINK + box.w);
      }
      maxReach = Math.max(maxReach, Math.abs(x0) + colW);
      cy += slot + TOPIC_GAP;
    }
    return cy - yTop - TOPIC_GAP;
  };

  // A project station: a full-width node on the spine. Its height follows its name.
  const stationH = (pr) => Math.max(PROJECT_H, Math.ceil(4 + 32 + 16 + 2 + lineCount(pr.name, W.project - 92, 18, 700) * 23 + 2 + lineCount('Unlocks when 12 prerequisites are met', W.project - 92, 13, 400) * 18 + SLACK));
  const putStation = (pr, ph, sy) => {
    const h = stationH(pr);
    place({ id: pr.id, type: 'project', position: { x: -W.project / 2, y: sy }, data: { id: pr.id, w: W.project }, width: W.project, height: h });
    spine.push(pr.id); spinePhase.push(ph.id);
    return h;
  };

  for (const ph of idx.phases) {
    const inPhase = spineOf.has(ph.id) ? comps.filter((c) => c.phase === ph.id) : [];
    // Major projects of this phase in the project order (projSeq), each with its unlock slot; a filter hides, never reorders.
    const pending = only ? [] : mapProjects(idx, ph.id, (p) => path === 'all' ? !pillars.length : p.competencies.some((x) => idx.byId.get(x)?.pillar === path));
    const projects = pending.slice();
    if (!inPhase.length && !projects.length) continue;
    const top = y;
    const msH = milestoneHeight(ph, W.milestone);
    place({ id: `ms-${ph.id}`, type: 'milestone', position: { x: -W.milestone / 2, y }, data: { phase: ph, w: W.milestone, path }, width: W.milestone, height: msH });
    spine.push(`ms-${ph.id}`); spinePhase.push(ph.id);
    y += msH + 80;

    // Sections are the layer runs of the shared sequence: consecutive items of one layer (mapSpine), in sequence order.
    // A parallel layer says so in its name; the unlayered leadership slot says that it has no order. Cards sit left or right by
    // their place in the sequence (spineSide), so a filter never moves a card to the other side.
    const sections = (spineOf.get(ph.id) || []).map((run) => ({
      key: run.key, label: run.ordered ? run.label : `${run.label} · no order among these`, layer: run.layer, parallel: run.parallel, ordered: run.ordered, list: run.ids.map((id) => idx.byId.get(id)),
    }));

    // Projects whose unlock slot is before `slot` come first: placed on the spine between hubs (a filter never moves them).
    const flushBefore = (slot) => { while (pending.length && pending[0].unlock < slot) { const h = putStation(idx.projById.get(pending.shift().id), ph, y); y += h + BLOCK; } };
    for (const sec of sections) {
      flushBefore(idx.seq.indexOf(sec.list[0].id));
      let hubId = `hub-${ph.id}-${sec.key}`;
      let hw = hubWidth(sec.label);
      let hubNode = place({ id: hubId, type: 'topic', position: { x: -hw / 2, y }, data: { layer: sec.layer, parallel: sec.parallel, ordered: sec.ordered, label: sec.label, ids: sec.list.map((c) => c.id), w: hw }, width: hw, height: HUB_H });
      spine.push(hubId); spinePhase.push(ph.id);

      // Cards are placed in sequence order, each on its side. Each side stacks from the hub, but a card is never placed level with
      // or above the one before it in the sequence (STAGGER lower at least), so reading top to bottom is reading in sequence order.
      let bottom = y + HUB_H;
      const cursor = { left: y, right: y };
      let prevY = null;
      for (const [ci, c] of sec.list.entries()) {
        // A project that unlocks inside this run sits on the spine right after the card at its unlock slot (S1): a full-width band, so
        // both sides continue below it.
        const here = [];
        while (prevY !== null && pending.length && pending[0].unlock < idx.seq.indexOf(c.id)) {
          const sy = Math.max(cursor.left, cursor.right, prevY + STAGGER);
          const id = pending.shift().id; here.push(id);
          const h = putStation(idx.projById.get(id), ph, sy);
          cursor.left = sy + h + STACK; cursor.right = cursor.left; prevY = sy; bottom = Math.max(bottom, sy + h);
        }
        if (here.length) {
          // A continuation hub (layout only: no new layer, slot or prerequisite) right below the station(s): the cards after it hang
          // from it, so no connector from the hub above runs behind a station. The hub above keeps the cards before the station.
          const upTo = new Set(sec.list.slice(0, ci).map((q) => q.id));
          hubNode.data.ids = hubNode.data.ids.filter((q) => upTo.has(q));
          const cy2 = cursor.left - STACK + HUB_AFTER;
          const label = `${sec.label} · continued after ${here.join(', ')}`;
          hw = hubWidth(label); hubId = `hub-${ph.id}-${sec.key}-after-${here[here.length - 1]}`;
          hubNode = place({ id: hubId, type: 'topic', position: { x: -hw / 2, y: cy2 }, data: { layer: sec.layer, parallel: sec.parallel, ordered: sec.ordered, label, ids: sec.list.slice(ci).map((q) => q.id), w: hw }, width: hw, height: HUB_H });
          spine.push(hubId); spinePhase.push(ph.id);
          cursor.left = cy2; cursor.right = cy2; bottom = Math.max(bottom, cy2 + HUB_H);
        }
        const dirName = spineSide(idx, c.id);
        {
          const dir = dirName === 'right' ? 1 : -1;
          const cy = Math.max(cursor[dirName], prevY === null ? y : prevY + STAGGER);
          const tree = trim(c.treeResolved || [], 1, maxDepth);
          const ch = compHeight(c, inline);
          const inner0 = hw / 2 + HUB_GAP;
          const cx0 = dir > 0 ? inner0 : -inner0 - SIZES.comp;
          const th = tree.length ? layTree(c, tree, dir > 0 ? cx0 + SIZES.comp + LEVEL_GAP : cx0 - LEVEL_GAP, cy, dir) : 0;
          const bh = Math.max(ch, th);
          const inner = hw / 2 + HUB_GAP;
          const cx = dir > 0 ? inner : -inner - SIZES.comp;
          place({ id: c.id, type: 'comp', position: { x: cx, y: cy }, data: { id: c.id, side: dirName, inline }, width: SIZES.comp, height: ch });
          edges.push({
            id: `br-${c.id}`, source: hubId, target: c.id,
            sourceHandle: dir > 0 ? 'r' : 'l', targetHandle: dir > 0 ? 'l' : 'r',
            type: 'smoothstep', pathOptions: { borderRadius: 12 },
            className: `rm-branch rm-p-${c.pillar}${c.priority === 'E' ? '' : ' rm-dashed'}`, focusable: false, selectable: false, data: { comp: c.id },
          });
          maxReach = Math.max(maxReach, Math.abs(cx) + SIZES.comp);
          cursor[dirName] = cy + bh + STACK;
          prevY = cy;
          bottom = Math.max(bottom, cursor[dirName] - STACK);
        }
      }
      y = bottom + BLOCK;
    }

    flushBefore(Infinity); // the rest follow the last card of the phase
    phaseBounds[ph.id] = { top, bottom: y };
    y += PHASE_GAP - BLOCK;
  }
  place({ id: 'destination', type: 'destination', position: { x: -W.milestone / 2, y }, data: { w: W.milestone, ...(end || {}) }, width: W.milestone, height: 136 });
  spine.push('destination'); spinePhase.push(idx.phases.length + 1);

  for (let i = 0; i < spine.length - 1; i += 1) {
    edges.push({ id: `sp-${i}`, source: spine[i], target: spine[i + 1], sourceHandle: 'b', targetHandle: 't', type: 'straight', className: spinePhase[i + 1] <= currentPhase ? 'rm-spine rm-spine-done' : 'rm-spine', focusable: false, selectable: false });
  }
  const reach = maxReach + 40;
  for (const id of Object.keys(phaseBounds)) {
    const b = phaseBounds[id];
    phaseBounds[id] = { x: -reach, y: b.top - 40, width: reach * 2, height: b.bottom - b.top };
  }
  return { nodes, edges, phaseBounds, comps };
}

// Dependency lines for the focused competency: what it needs, what helps, what it unlocks.
export function dependencyEdges(idx, focus) {
  const c = idx.byId.get(focus);
  if (!c) return [];
  const out = [];
  c.prereqs.forEach((p) => out.push({ id: `dep-n-${p}`, source: p, target: focus, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-needs', markerEnd: 'rm-arrow-ink' }));
  c.recommended.forEach((p) => { if (idx.byId.has(p)) out.push({ id: `dep-h-${p}`, source: p, target: focus, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-helps' }); });
  (idx.dependents.get(focus) || []).forEach((d) => out.push({ id: `dep-u-${d}`, source: focus, target: d, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-unlocks', markerEnd: 'rm-arrow-cobalt' }));
  // Drawn beneath the cards: a line may pass under a card but never covers one.
  return out.map((e) => ({ ...e, type: 'default', focusable: false, selectable: false, zIndex: -1 }));
}

// Resources map: each resource is a hub on the spine, in the table's first-encounter order (the caller's `ids`).
// It fans out into one row per competency it serves, in the Map order (a filter over idx.seq.list, never Map insertion order): a label, then a box of the topics it teaches.
// `ids` is the filtered, ordered list from the Resources tab, so the map and the table always show the same set.
// Resources that teach no mapped topic have nothing to fan out into and are left off the map.
// groups: { resourceId: groupKey } for resources in an unordered block; members are not chained by a spine edge and carry a flag.
export function buildResourceLayout(idx, { ids = [], groups = {} }) {
  const nodes = [];
  const edges = [];
  const seen = new Set();
  const list = ids.map((id) => idx.resById.get(id)).filter((r) => r && (idx.resTopics.get(r.id) || []).length && !seen.has(r.id) && seen.add(r.id));
  let y = 0;
  let prev = null;
  list.forEach((r, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const topics = (idx.resTopics.get(r.id) || []).map((id) => idx.topicById.get(id)).filter(Boolean);
    const byComp = new Map();
    for (const tp of topics) { if (!byComp.has(tp.comp)) byComp.set(tp.comp, []); byComp.get(tp.comp).push(tp); }
    const w = 400;
    const rows = idx.seq.list.filter((i) => byComp.has(i.id)).map((i) => [i.id, byComp.get(i.id)]).map(([comp, ts]) => {
      const box = packChips(ts.map((tp) => ({ id: tp.id, t: tp.t, type: tp.type, depth: 2 })));
      return { comp, label: comp + ' · ' + idx.byId.get(comp).title, box, h: Math.max(NODE_H, box.h) };
    });
    const rh = 28 + 2 + 16 + 6 + lineCount(r.title, w - 38, 17, 700) * 21 + 6 + lineCount(r.provider + ' · teaches ' + topics.length + ' topics · 99 of 99 done', w - 38, 13, 400) * 18 + (groups[r.id] ? 18 : 0) + SLACK;
    const h = Math.max(rh, rows.reduce((a, rw) => a + rw.h + TOPIC_GAP, -TOPIC_GAP));
    nodes.push({ id: 'res-' + r.id, type: 'resource', position: { x: -w / 2, y: y + Math.max(0, (h - rh) / 2) }, data: { res: r.id, w, count: topics.length, group: groups[r.id] || null }, width: w, height: rh });
    if (prev && !(groups[r.id] && groups[r.id] === groups[list[i - 1].id])) edges.push({ id: 'rs-' + i, source: prev, target: 'res-' + r.id, sourceHandle: 'b', targetHandle: 't', type: 'straight', className: 'rm-spine', focusable: false, selectable: false });
    prev = 'res-' + r.id;
    const gx = dir > 0 ? w / 2 + 72 : -w / 2 - 72;
    let gy = y;
    for (const rw of rows) {
      const pillar = idx.byId.get(rw.comp).pillar;
      const gw = Math.max(220, topicNodeWidth({ t: rw.label }, { weight: 700 }));
      const gid = 'rg-' + r.id + '-' + rw.comp;
      nodes.push({ id: gid, type: 'tnode', position: { x: dir > 0 ? gx : gx - gw, y: gy }, data: { label: rw.label, comp: rw.comp, pillar, depth: 1, side: dir > 0 ? 'right' : 'left', w: gw, group: true }, width: gw, height: NODE_H });
      edges.push({ id: 're-' + gid, source: 'res-' + r.id, target: gid, sourceHandle: dir > 0 ? 'r' : 'l', targetHandle: dir > 0 ? 'l' : 'r', type: 'smoothstep', pathOptions: { borderRadius: 10 }, className: 'rm-branch rm-p-' + pillar, focusable: false, selectable: false });
      const bid = 'rb-' + r.id + '-' + rw.comp;
      const bx = dir > 0 ? gx + gw + CHIP_LINK : gx - gw - CHIP_LINK - rw.box.w;
      nodes.push({ id: bid, type: 'tcluster', position: { x: bx, y: gy }, data: { items: rw.box.items, comp: rw.comp, pillar, side: dir > 0 ? 'right' : 'left', w: rw.box.w, h: rw.box.h }, width: rw.box.w, height: rw.box.h });
      edges.push({ id: 'rk-' + bid, source: gid, target: bid, sourceHandle: dir > 0 ? 'r' : 'l', targetHandle: dir > 0 ? 'l' : 'r', type: 'smoothstep', pathOptions: { borderRadius: 8 }, className: 'rm-tline rm-p-' + pillar + ' rm-d2', focusable: false, selectable: false });
      gy += rw.h + TOPIC_GAP;
    }
    y += h + 96;
  });
  return { nodes, edges, count: list.length };
}
