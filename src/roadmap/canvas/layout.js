// Places a roadmap path on an infinite canvas, roadmap.sh style:
//   phase milestone > section hub (a pillar in the combined path, a skill group in a pillar path)
//   > competency card > topic tree (up to three levels of topics, skills, tools and standards).
// Every node is sized to its text: nothing is truncated. Subtrees are laid out as tidy trees
// that grow outward from the spine, each parent centred on its children.

import { PILLAR_ORDER, pillarName } from '../ui';
import { textWidth, tagWidth, lineCount } from './measure';

export const SIZES = { comp: 320, milestone: 680, project: 600 };
const HUB_GAP = 72;        // hub edge to competency card
const LEVEL_GAP = 56;      // between tree levels
const ROW = 44;            // vertical slot per topic row (node 34 + gap 10)
const NODE_H = 34;
const STACK = 40;          // between competency blocks
const BLOCK = 96;          // between sections
const PHASE_GAP = 180;
const MILESTONE_H = 150;
const HUB_H = 48;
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

// Which competencies a path shows: the pillar's own, plus the shared foundations they build on.
export function pathCompetencies(idx, path) {
  if (path === 'all') return idx.competencies;
  const need = new Set();
  const visit = (id) => {
    for (const p of idx.byId.get(id).prereqs) {
      const pc = idx.byId.get(p);
      if (pc.pillar === 'SF' && !need.has(p)) { need.add(p); visit(p); }
    }
  };
  idx.competencies.filter((c) => c.pillar === path).forEach((c) => visit(c.id));
  return idx.competencies.filter((c) => c.pillar === path || need.has(c.id));
}

// Trim a topic tree to the chosen depth (detail: 0 none, 1 main topics, 3 every level).
const trim = (list, depth, max) => (depth > max ? [] : list.map((n) => ({ ...n, kids: trim(n.kids || [], depth + 1, max) })));
const rows = (n) => (n.kids?.length ? n.kids.reduce((a, k) => a + rows(k), 0) : 1);

export function buildLayout(idx, { path = 'all', detail = 1, pillars = [], narrow = false, currentPhase = 1 }) {
  const maxDepth = detail;
  const inline = narrow && detail === 0; // phone at competency level: each card lists its topics as chips
  // A phone shows the same two-sided map as a wide screen (as roadmap.sh does), opened zoomed to fit the width;
  // at Competencies level each card lists its topics as chips; deeper levels draw the topic trees as on desktop.
  const W = { milestone: SIZES.milestone, project: SIZES.project };
  const comps = pathCompetencies(idx, path).filter((c) => !pillars.length || pillars.includes(c.pillar));
  const nodes = [];
  const edges = [];
  const spine = [];
  const spinePhase = [];
  const phaseBounds = {};
  let y = 0;
  let side = 0;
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

  for (const ph of idx.phases) {
    const inPhase = comps.filter((c) => c.phase === ph.id);
    const projects = idx.projects.filter((p) => p.phase === ph.id && (path === 'all' ? !pillars.length : p.competencies.some((x) => idx.byId.get(x)?.pillar === path)));
    if (!inPhase.length && !projects.length) continue;
    const top = y;
    const msH = milestoneHeight(ph, W.milestone);
    place({ id: `ms-${ph.id}`, type: 'milestone', position: { x: -W.milestone / 2, y }, data: { phase: ph, w: W.milestone, path }, width: W.milestone, height: msH });
    spine.push(`ms-${ph.id}`); spinePhase.push(ph.id);
    y += msH + 80;

    // Sections: pillars in the combined path, skill groups (in curriculum order) in a pillar path.
    const sections = [];
    if (path === 'all') {
      for (const p of PILLAR_ORDER) {
        const list = inPhase.filter((c) => c.pillar === p);
        if (list.length) sections.push({ key: p, label: pillarName(idx, p), pillar: p, list });
      }
    } else {
      for (const c of inPhase) {
        const key = `${c.pillar}:${c.group}`;
        let sec = sections.find((x) => x.key === key);
        if (!sec) { sec = { key, label: c.pillar === path ? c.group : `Foundations: ${c.group}`, pillar: c.pillar, list: [] }; sections.push(sec); }
        sec.list.push(c);
      }
      sections.sort((a, b) => (a.pillar === path) - (b.pillar === path));
    }

    for (const sec of sections) {
      side += 1;
      const firstLeft = side % 2 === 1;
      const hubId = `hub-${ph.id}-${sec.key}`;
      const hw = hubWidth(sec.label);
      place({ id: hubId, type: 'topic', position: { x: -hw / 2, y }, data: { pillar: sec.pillar, label: sec.label, ids: sec.list.map((c) => c.id), w: hw }, width: hw, height: HUB_H });
      spine.push(hubId); spinePhase.push(ph.id);

      const cols = { left: [], right: [] };
      sec.list.forEach((c, i) => cols[(i % 2 === 0) === firstLeft ? 'left' : 'right'].push(c));
      let bottom = y + HUB_H;
      for (const dirName of ['left', 'right']) {
        const dir = dirName === 'right' ? 1 : -1;
        let cy = y;
        for (const c of cols[dirName]) {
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
          cy += bh + STACK;
        }
        bottom = Math.max(bottom, cy - STACK);
      }
      y = bottom + BLOCK;
    }

    for (const pr of projects) {
      const prH = Math.max(PROJECT_H, Math.ceil(4 + 32 + 16 + 2 + lineCount(pr.name, W.project - 92, 18, 700) * 23 + 2 + lineCount('Unlocks when 12 prerequisites are met', W.project - 92, 13, 400) * 18 + SLACK));
      place({ id: pr.id, type: 'project', position: { x: -W.project / 2, y }, data: { id: pr.id, w: W.project }, width: W.project, height: prH });
      spine.push(pr.id); spinePhase.push(ph.id);
      y += prH + BLOCK;
    }
    phaseBounds[ph.id] = { top, bottom: y };
    y += PHASE_GAP - BLOCK;
  }
  place({ id: 'destination', type: 'destination', position: { x: -W.milestone / 2, y }, data: { w: W.milestone }, width: W.milestone, height: 136 });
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

// Resources map: each resource is a hub on the spine, ordered by the phase it is first used in.
// It fans out into one row per competency it serves: a label, then a box of the topics it teaches.
export function buildResourceLayout(idx, { scope = 'all', focus = [], phase = 1, cost = '' }) {
  const nodes = [];
  const edges = [];
  const firstPhase = (r) => Math.min(...(idx.usedBy.get(r.id) || []).map((u) => idx.byId.get(u.id)?.phase || 9));
  let list = idx.resources.filter((r) => (idx.resTopics.get(r.id) || []).length);
  if (scope === 'focus') list = list.filter((r) => (idx.usedBy.get(r.id) || []).some((u) => focus.includes(u.id)));
  if (scope === 'phase') list = list.filter((r) => firstPhase(r) === phase);
  if (cost) list = list.filter((r) => r.cost === cost);
  list.sort((a, b) => firstPhase(a) - firstPhase(b) || a.title.localeCompare(b.title));
  let y = 0;
  let prev = null;
  list.forEach((r, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const topics = (idx.resTopics.get(r.id) || []).map((id) => idx.topicById.get(id)).filter(Boolean);
    const byComp = new Map();
    for (const tp of topics) { if (!byComp.has(tp.comp)) byComp.set(tp.comp, []); byComp.get(tp.comp).push(tp); }
    const w = 400;
    const rows = [...byComp.entries()].map(([comp, ts]) => {
      const box = packChips(ts.map((tp) => ({ id: tp.id, t: tp.t, type: tp.type, depth: 2 })));
      return { comp, label: comp + ' · ' + idx.byId.get(comp).title, box, h: Math.max(NODE_H, box.h) };
    });
    const rh = 28 + 2 + 16 + 6 + lineCount(r.title, w - 38, 17, 700) * 21 + 6 + lineCount(r.provider + ' · teaches ' + topics.length + ' topics', w - 38, 13, 400) * 18 + SLACK;
    const h = Math.max(rh, rows.reduce((a, rw) => a + rw.h + TOPIC_GAP, -TOPIC_GAP));
    nodes.push({ id: 'res-' + r.id, type: 'resource', position: { x: -w / 2, y: y + Math.max(0, (h - rh) / 2) }, data: { res: r.id, w, count: topics.length }, width: w, height: rh });
    if (prev) edges.push({ id: 'rs-' + i, source: prev, target: 'res-' + r.id, sourceHandle: 'b', targetHandle: 't', type: 'straight', className: 'rm-spine', focusable: false, selectable: false });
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
