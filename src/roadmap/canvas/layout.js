// Places the roadmap on an infinite canvas: a vertical spine at x = 0, phases as milestones,
// one topic per pillar per phase on the spine, competencies branching left and right,
// project checkpoints on the spine. Pure function of the curriculum and the view options.

import { PILLAR_ORDER } from '../ui';

export const SIZES = { comp: 300, topic: 250, milestone: 580, project: 540 };
const BRANCH = 150;      // gap between the spine and a competency column
const STACK = 16;        // vertical gap between competencies in a column
const BLOCK = 64;        // gap between topic blocks
const PHASE_GAP = 110;   // gap before each milestone

// Height estimates for nodes, so the layout needs no measuring pass.
const textWidth = (s, px) => s.length * px;
export function compHeight(c, showTopics) {
  const titleLines = Math.max(1, Math.ceil(textWidth(c.title, 7.6) / 205));
  let h = 30 + titleLines * 19 + 18;
  if (showTopics && c.topics?.length) {
    let rows = 1;
    let line = 0;
    for (const t of c.topics) {
      const w = textWidth(t, 6.4) + 16;
      if (line + w > 250) { rows += 1; line = w; } else line += w + 4;
    }
    h += 8 + rows * 22;
  }
  return Math.round(h);
}
const MILESTONE_H = 168;
const TOPIC_H = 44;
const PROJECT_H = 92;

export function buildLayout(idx, { showTopics, pillars, narrow }) {
  // Phones: one column. The spine runs down the left and every competency branches right.
  const W = narrow ? { milestone: 470, project: 470, left: -125 } : { milestone: SIZES.milestone, project: SIZES.project, left: null };
  const nodes = [];
  const spine = [];
  const branches = [];
  const phaseBounds = {};
  let y = 0;
  let side = 0;

  const place = (n) => { nodes.push(n); return n; };

  for (const ph of idx.phases) {
    const top = y;
    const ms = place({ id: `ms-${ph.id}`, type: 'milestone', position: { x: -W.milestone / 2, y }, data: { phase: ph, w: W.milestone }, width: W.milestone, height: MILESTONE_H });
    spine.push(ms.id);
    y += MILESTONE_H + 70;

    for (const p of PILLAR_ORDER) {
      if (pillars.length && !pillars.includes(p)) continue;
      const list = idx.competencies.filter((c) => c.phase === ph.id && c.pillar === p);
      if (!list.length) continue;
      side += 1;
      const firstLeft = side % 2 === 1;
      const topicId = `tp-${ph.id}-${p}`;
      place({ id: topicId, type: 'topic', position: { x: -SIZES.topic / 2, y }, data: { pillar: p, phase: ph.id, ids: list.map((c) => c.id) }, width: SIZES.topic, height: TOPIC_H });
      spine.push(topicId);

      const columns = { left: [], right: [] };
      list.forEach((c, i) => columns[narrow ? 'right' : (i % 2 === 0) === firstLeft ? 'left' : 'right'].push(c));
      let bottom = y + TOPIC_H;
      for (const dir of ['left', 'right']) {
        let cy = narrow ? y + TOPIC_H + 14 : y - 8;
        for (const c of columns[dir]) {
          const h = compHeight(c, showTopics);
          const x = dir === 'left' ? -SIZES.topic / 2 - BRANCH - SIZES.comp : narrow ? SIZES.topic / 2 + 40 : SIZES.topic / 2 + BRANCH;
          place({ id: c.id, type: 'comp', position: { x, y: cy }, data: { id: c.id, side: dir }, width: SIZES.comp, height: h });
          branches.push({ from: topicId, to: c.id, dir, essential: c.priority === 'E', pillar: p });
          cy += h + STACK;
        }
        bottom = Math.max(bottom, cy - STACK);
      }
      y = bottom + BLOCK;
    }

    if (!pillars.length) {
      for (const pr of idx.projects.filter((x) => x.phase === ph.id)) {
        place({ id: pr.id, type: 'project', position: { x: -W.project / 2, y }, data: { id: pr.id, w: W.project }, width: W.project, height: PROJECT_H });
        spine.push(pr.id);
        y += PROJECT_H + BLOCK;
      }
    }
    phaseBounds[ph.id] = narrow
      ? { x: -W.milestone / 2 - 20, y: top - 40, width: SIZES.topic / 2 + 40 + SIZES.comp + W.milestone / 2 + 60, height: y - top }
      : { x: -SIZES.topic / 2 - BRANCH - SIZES.comp - 40, y: top - 40, width: (SIZES.topic / 2 + BRANCH + SIZES.comp + 40) * 2, height: y - top };
    y += PHASE_GAP - BLOCK;
  }
  const dest = place({ id: 'destination', type: 'destination', position: { x: -W.milestone / 2, y }, data: { w: W.milestone }, width: W.milestone, height: 130 });
  spine.push(dest.id);

  const edges = [];
  for (let i = 0; i < spine.length - 1; i += 1) {
    edges.push({ id: `sp-${i}`, source: spine[i], target: spine[i + 1], sourceHandle: 'b', targetHandle: 't', type: 'straight', className: 'rm-spine', focusable: false, selectable: false });
  }
  for (const b of branches) {
    edges.push({
      id: `br-${b.to}`,
      source: b.from,
      target: b.to,
      sourceHandle: b.dir === 'left' ? 'l' : 'r',
      targetHandle: b.dir === 'left' ? 'r' : 'l',
      type: 'default',
      className: `rm-branch rm-p-${b.pillar}${b.essential ? '' : ' rm-dashed'}`,
      focusable: false,
      selectable: false,
      data: { comp: b.to },
    });
  }
  return { nodes, edges, phaseBounds };
}

// Dependency lines for the focused competency: what it needs, what helps, what it unlocks.
export function dependencyEdges(idx, focus) {
  const c = idx.byId.get(focus);
  if (!c) return [];
  const out = [];
  c.prereqs.forEach((p) => out.push({ id: `dep-n-${p}`, source: p, target: focus, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-needs', animated: true }));
  c.recommended.forEach((p) => { if (idx.byId.has(p)) out.push({ id: `dep-h-${p}`, source: p, target: focus, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-helps' }); });
  (idx.dependents.get(focus) || []).forEach((d) => out.push({ id: `dep-u-${d}`, source: focus, target: d, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-unlocks', animated: true }));
  return out.map((e) => ({ ...e, type: 'default', focusable: false, selectable: false, zIndex: 5 }));
}
