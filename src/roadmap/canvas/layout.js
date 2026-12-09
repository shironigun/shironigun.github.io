// Places the roadmap on an infinite canvas, roadmap.sh style, as a four-level tree:
//   phase milestone (on the spine) > pillar topic (on the spine) > competency > topic leaves.
// The spine runs down x = 0; competencies branch left and right, and each competency's
// topics fan out further as their own nodes. Pure function of the curriculum and the options.

import { PILLAR_ORDER, pillarName } from '../ui';

export const SIZES = { comp: 280, leaf: 216, milestone: 640, project: 560 };
const COL = 192;          // spine to the inner edge of a competency column
const LEAF_OFFSET = 56;   // competency to its topic leaves
const LEAF_H = 32;
const LEAF_GAP = 8;
const STACK = 24;         // between competency blocks in a column
const BLOCK = 80;         // between pillar topics
const PHASE_GAP = 160;
const MILESTONE_H = 140;
const TOPIC_H = 44;
const PROJECT_H = 88;

const textWidth = (s, px) => s.length * px;

// Height estimate for a competency card (no measuring pass needed).
export function compHeight(c, inlineTopics) {
  const titleLines = Math.max(1, Math.ceil(textWidth(c.title, 7.7) / 200));
  let h = 24 + Math.min(2, titleLines) * 20 + 10 + 16 + 12;
  if (inlineTopics && c.topics?.length) {
    let rows = 1;
    let line = 0;
    for (const t of c.topics) {
      const w = textWidth(t, 6.5) + 16;
      if (line + w > 240) { rows += 1; line = w; } else line += w + 4;
    }
    h += 8 + rows * 23;
  }
  return Math.round(h);
}

// Width of a pillar topic chip: grows with its name so the text always fits on one line.
export const topicWidth = (name) => Math.min(420, Math.max(230, Math.round(textWidth(name, 9.4) + 104)));

export function buildLayout(idx, { topicMode = 'branches', pillars = [], narrow = false, currentPhase = 1 }) {
  const mode = narrow ? 'hidden' : topicMode;
  const leaves = mode === 'branches';
  const W = narrow ? { milestone: 470, project: 470 } : { milestone: SIZES.milestone, project: SIZES.project };
  const nodes = [];
  const spine = [];
  const branches = [];
  const leafEdges = [];
  const phaseBounds = {};
  const reach = narrow ? 0 : COL + SIZES.comp + (leaves ? LEAF_OFFSET + SIZES.leaf : 0) + 40;
  let y = 0;
  let side = 0;
  const place = (n) => { nodes.push({ ...n, data: { ...n.data, phaseId: n.data.phaseId } }); return n; };
  const spinePhase = [];

  for (const ph of idx.phases) {
    const top = y;
    const ms = place({ id: `ms-${ph.id}`, type: 'milestone', position: { x: -W.milestone / 2, y }, data: { phase: ph, w: W.milestone }, width: W.milestone, height: MILESTONE_H });
    spine.push(ms.id); spinePhase.push(ph.id);
    y += MILESTONE_H + 72;

    for (const p of PILLAR_ORDER) {
      if (pillars.length && !pillars.includes(p)) continue;
      const list = idx.competencies.filter((c) => c.phase === ph.id && c.pillar === p);
      if (!list.length) continue;
      side += 1;
      const firstLeft = side % 2 === 1;
      const topicId = `tp-${ph.id}-${p}`;
      const tw = topicWidth(pillarName(idx, p));
      place({ id: topicId, type: 'topic', position: { x: -tw / 2, y }, data: { pillar: p, phase: ph.id, ids: list.map((c) => c.id), w: tw }, width: tw, height: TOPIC_H });
      spine.push(topicId); spinePhase.push(ph.id);

      const columns = { left: [], right: [] };
      list.forEach((c, i) => columns[narrow ? 'right' : (i % 2 === 0) === firstLeft ? 'left' : 'right'].push(c));
      let bottom = y + TOPIC_H;
      for (const dir of ['left', 'right']) {
        let cy = narrow ? y + TOPIC_H + 16 : y - 10;
        for (const c of columns[dir]) {
          const ch = compHeight(c, mode === 'inline');
          const k = leaves ? (c.topics?.length || 0) : 0;
          const lh = k ? k * LEAF_H + (k - 1) * LEAF_GAP : 0;
          const bh = Math.max(ch, lh + 6);
          const cx = narrow ? tw / 2 + 36 : dir === 'left' ? -COL - SIZES.comp : COL;
          place({ id: c.id, type: 'comp', position: { x: cx, y: cy }, data: { id: c.id, side: dir, inline: mode === 'inline' }, width: SIZES.comp, height: ch });
          branches.push({ from: topicId, to: c.id, dir, essential: c.priority === 'E', pillar: p });
          if (k) {
            const lx = dir === 'left' ? cx - LEAF_OFFSET - SIZES.leaf : cx + SIZES.comp + LEAF_OFFSET;
            let ly = cy + 6;
            c.topics.forEach((t, i) => {
              const id = `lf-${c.id}-${i}`;
              place({ id, type: 'leaf', position: { x: lx, y: ly }, data: { comp: c.id, text: t, pillar: p, side: dir }, width: SIZES.leaf, height: LEAF_H });
              leafEdges.push({ id: `le-${c.id}-${i}`, source: c.id, target: id, sourceHandle: dir === 'left' ? 'l' : 'r', targetHandle: dir === 'left' ? 'r' : 'l', type: 'smoothstep', pathOptions: { borderRadius: 8 }, className: `rm-leafline rm-p-${p}`, focusable: false, selectable: false, data: { comp: c.id } });
              ly += LEAF_H + LEAF_GAP;
            });
          }
          cy += bh + STACK;
        }
        bottom = Math.max(bottom, cy - STACK);
      }
      y = bottom + BLOCK;
    }

    if (!pillars.length) {
      for (const pr of idx.projects.filter((x) => x.phase === ph.id)) {
        place({ id: pr.id, type: 'project', position: { x: -W.project / 2, y }, data: { id: pr.id, w: W.project }, width: W.project, height: PROJECT_H });
        spine.push(pr.id); spinePhase.push(ph.id);
        y += PROJECT_H + BLOCK;
      }
    }
    phaseBounds[ph.id] = narrow
      ? { x: -W.milestone / 2 - 20, y: top - 40, width: W.milestone / 2 + 160 + SIZES.comp + 60, height: y - top }
      : { x: -reach, y: top - 40, width: reach * 2, height: y - top };
    y += PHASE_GAP - BLOCK;
  }
  const dest = place({ id: 'destination', type: 'destination', position: { x: -W.milestone / 2, y }, data: { w: W.milestone }, width: W.milestone, height: 136 });
  spine.push(dest.id); spinePhase.push(idx.phases.length + 1);

  const edges = [];
  for (let i = 0; i < spine.length - 1; i += 1) {
    edges.push({ id: `sp-${i}`, source: spine[i], target: spine[i + 1], sourceHandle: 'b', targetHandle: 't', type: 'straight', className: spinePhase[i + 1] <= currentPhase ? 'rm-spine rm-spine-done' : 'rm-spine', focusable: false, selectable: false });
  }
  for (const b of branches) {
    edges.push({
      id: `br-${b.to}`,
      source: b.from,
      target: b.to,
      sourceHandle: b.dir === 'left' ? 'l' : 'r',
      targetHandle: b.dir === 'left' ? 'r' : 'l',
      type: 'smoothstep',
      pathOptions: { borderRadius: 12 },
      className: `rm-branch rm-p-${b.pillar}${b.essential ? '' : ' rm-dashed'}`,
      focusable: false,
      selectable: false,
      data: { comp: b.to },
    });
  }
  edges.push(...leafEdges);
  return { nodes, edges, phaseBounds };
}

// Dependency lines for the focused competency: what it needs, what helps, what it unlocks.
export function dependencyEdges(idx, focus) {
  const c = idx.byId.get(focus);
  if (!c) return [];
  const out = [];
  c.prereqs.forEach((p) => out.push({ id: `dep-n-${p}`, source: p, target: focus, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-needs', markerEnd: 'rm-arrow-ink' }));
  c.recommended.forEach((p) => { if (idx.byId.has(p)) out.push({ id: `dep-h-${p}`, source: p, target: focus, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-helps' }); });
  (idx.dependents.get(focus) || []).forEach((d) => out.push({ id: `dep-u-${d}`, source: focus, target: d, sourceHandle: 'b', targetHandle: 't', className: 'rm-dep rm-dep-unlocks', markerEnd: 'rm-arrow-cobalt' }));
  return out.map((e) => ({ ...e, type: 'default', focusable: false, selectable: false, zIndex: 5 }));
}
