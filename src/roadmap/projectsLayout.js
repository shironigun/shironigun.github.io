// The transit line's geometry, computed from the data and kept free of React so tests can check it.
// Each phase is a stop, each major project a station after its phase's stop. A second major in the same phase
// goes on a branch under the first; the branch leaves after the project it needs and rejoins before the first
// project that needs it (P2 to P4 to P5). Mini-projects are halts on the main line, never stations; practice
// challenges are diamonds on the main line. In a phase the order is: stop, mini-project halts, the major station,
// then the phase's challenges. Each phase is only as wide as its items, their captions and the branch need.
export const Y = 110;           // the main track
export const BY = 220;          // the branch track
export const ST = { w: 64, h: 46 };
export const HALT = 26;         // a halt is a rounded square this many pixels wide
export const DIA = 24;          // a challenge is a square this many pixels wide, turned 45 degrees (about 34 across)
export const DIA_SPAN = Math.ceil(DIA * Math.SQRT2);

// The sizes of the two small markers on the main line and of their captions (name above, state note below).
export const MARK = {
  halt: { half: HALT / 2, capW: 92, nameH: 15, noteH: 14, up: 3, down: 3 },
  challenge: { half: DIA_SPAN / 2, capW: 96, nameH: 14, noteH: 14, up: 0, down: 1 },
};
// Readability at low zoom (P0-1). The HTML labels live inside the scaled stage, so below 100% their text shrinks with it.
// Below the point where a label would drop under its smallest on-screen size, its font size (never its position) is
// counter-scaled: effective size = base px x counterScale x zoom, never less than `min`. The boxes below are computed
// from the same factors, so the collision checks use the sizes the browser draws. At 100% and above every factor is 1.
export const TEXT = {
  stName: { px: 14, min: 12 },      // a station's name
  stNote: { px: 12.5, min: 10.5 },  // a station's note lines
  name: { px: 12, min: 11 },        // a halt's or a challenge's name
  note: { px: 11, min: 10.5 },      // their state notes
  phase: { px: 14, min: 11 },       // "Phase 3" and "no project"
  here: { px: 13, min: 11 },        // the "You are here" bubble
  haltId: { px: 11, min: 10 },      // the id inside a halt (the halt grows by the same factor, so the id always fits)
  chId: { px: 10, min: 10 },        // the id inside a diamond (likewise)
};
export const NOTES_COLLAPSE_BELOW = 0.9;   // below 90% the halts' and challenges' notes move into the preview
export const counterScale = (kind, z = 1) => Math.max(1, Math.ceil((TEXT[kind].min / (TEXT[kind].px * z)) * 1000) / 1000);
export const scaleSet = (z = 1) => Object.fromEntries(Object.keys(TEXT).map((k) => [k, counterScale(k, z)]));
export const effectivePx = (kind, z = 1) => TEXT[kind].px * counterScale(kind, z) * z;
export const notesCollapsed = (z = 1) => z < NOTES_COLLAPSE_BELOW;
// The scaled sizes of a marker's caption: names grow with the name text, notes with the note text.
// The markers themselves grow by their id's factor below ~90%, keeping their shape; at 100% and above they are 26 px and 24 px.
export const haltSize = (z = 1) => HALT * counterScale('haltId', z);
export const diaSize = (z = 1) => DIA * counterScale('chId', z);
export const diaHalf = (z = 1) => Math.ceil(diaSize(z) * Math.SQRT2) / 2;
const capMetrics = (kind, z) => {
  const m = { ...MARK[kind], half: kind === 'halt' ? haltSize(z) / 2 : diaHalf(z) };
  return { ...m, capW: Math.ceil(m.capW * counterScale('name', z)), nameH: m.nameH * counterScale('name', z), noteH: m.noteH * counterScale('note', z) };
};
// How far the text above the line grows upward (a name's extra height), so the bubble and phase labels rise by as much.
const riseAbove = (z) => {
  const kn = counterScale('name', z);
  return Math.ceil(Math.max(MARK.halt.nameH * kn - MARK.halt.nameH + (haltSize(z) - HALT) / 2, MARK.challenge.nameH * kn - MARK.challenge.nameH + (diaHalf(z) - MARK.challenge.half)));
};

// Horizontal room, in pixels between centres, that each neighbouring pair needs. The first two are the original
// spacing (a stop to its station, a station to the next stop); a phase with nothing in it is 170 wide.
const GAP = { stopToStation: 110, stationToStop: 150, emptyPhase: 170, stopToMark: 50, stopToMarkNoProject: 92, markPad: 8, markToStop: 28 };
const BRANCH_CLEAR = 40;        // where the branch curve leaves or joins the main line: nothing hangs below within this

// A phase's items (projects, mini-projects, challenges) in the ONE practical order (rank = position in `order`, the ids of
// practicalItems). A bucket by rank, never a sort: nothing here decides an order.
function sequence(views, challenges, phase, rank) {
  const slot = [];
  for (const v of views) if (v.phase === phase.id) slot[rank.get(v.id)] = { id: v.id, kind: v.kind === 'mini' ? 'mini' : 'major' };
  for (const c of challenges) if (c.phase === phase.id) slot[rank.get(c.id)] = { id: c.id, kind: 'challenge' };
  return slot.filter(Boolean);
}

// Every view and challenge item carries its `rank` in the one practical order (logic.js, from practicalOrder); nothing here orders.
export function layout(views, phases, deps, challenges = [], z = 1) {
  const rank = new Map([...views, ...challenges].map((x) => [x.id, x.rank]));
  const mk = { halt: capMetrics('halt', z), challenge: capMetrics('challenge', z) };
  const majorsAll = views.filter((v) => v.kind !== 'mini');
  // Which majors are on a branch, where each leaves the main line and which main-line project it rejoins.
  const branchIds = new Set();
  for (const ph of phases) sequence(views, [], ph, rank).filter((i) => i.kind === 'major').slice(1).forEach((i) => branchIds.add(i.id));
  const fromOf = (id) => deps.filter((d) => d.to === id && !branchIds.has(d.from)).map((d) => d.from).pop();
  const toOf = (id) => deps.filter((d) => d.from === id).map((d) => d.to)[0];
  const leaves = new Set([...branchIds].map(fromOf));
  const rejoins = new Set([...branchIds].map(toOf));

  let x = 70;
  const stops = [];
  const at = {};
  const halts = {};
  const chAt = {};
  const zones = [];          // main-line stretches near a branch curve, kept clear of anything hanging below the line
  let right = 0;
  const free = (cx, half) => {
    for (let i = 0; i < 6; i++) {
      const z = zones.find((q) => cx + half > q[0] && cx - half < q[1]);
      if (!z) break;
      cx = z[1] + half + 2;
    }
    return cx;
  };
  for (const ph of phases) {
    stops.push({ phase: ph, x });
    const items = sequence(views, challenges, ph, rank);
    if (!items.length) { x += GAP.emptyPhase; continue; }
    const hasProject = items.some((i) => i.kind !== 'challenge');
    let prev = { x, kind: 'stop', half: 0 };
    const place = (kind, id) => {
      const m = mk[kind];
      let dx;
      if (prev.kind === 'stop') dx = kind === 'major' ? GAP.stopToStation : (!hasProject ? GAP.stopToMarkNoProject : GAP.stopToMark);
      else if (kind === 'major') dx = prev.half + ST.w / 2 + GAP.markPad;
      else if (prev.kind === 'major') dx = ST.w / 2 + m.capW / 2 + GAP.markPad;
      else dx = prev.half + m.capW / 2 + GAP.markPad;
      let cx = prev.x + dx;
      if (kind === 'major') {
        // A station that a branch rejoins: the curve starts 110 px before it, so the item before must end earlier.
        if (rejoins.has(id) && prev.kind !== 'stop') cx = Math.max(cx, prev.x + prev.low + GAP.stopToStation + 2);
      } else {
        cx = free(cx, m.capW / 2);
      }
      return cx;
    };
    let main = null;
    for (const it of items) {
      if (it.kind === 'mini') {
        const cx = place('halt', it.id);
        halts[it.id] = { x: cx, y: Y, capW: mk.halt.capW, capDx: 0 };
        prev = { x: cx, kind: 'halt', half: mk.halt.capW / 2, low: mk.halt.capW / 2 };
      } else if (it.kind === 'major') {
        if (main) { at[it.id] = { x: at[main].x, y: BY, branch: true }; continue; }
        main = it.id;
        const cx = place('major', it.id);
        at[it.id] = { x: cx, y: Y, branch: false };
        if (leaves.has(it.id)) zones.push([cx + ST.w / 2 - 2, cx + ST.w / 2 + BRANCH_CLEAR]);
        prev = { x: cx, kind: 'major', half: ST.w / 2, low: ST.w / 2 };
      } else {
        const cx = place('challenge', it.id);
        chAt[it.id] = { x: cx, y: Y, capW: mk.challenge.capW, capDx: 0 };
        prev = { x: cx, kind: 'challenge', half: mk.challenge.capW / 2, low: mk.challenge.capW / 2 };
      }
    }
    x = prev.x + (prev.kind === 'major' ? GAP.stationToStop : prev.half + GAP.markToStop);
    right = Math.max(right, prev.x + (prev.kind === 'major' ? Math.ceil(LABEL.w / 2 * counterScale('stNote', z)) : prev.half));
  }
  // The line ends 40 px after the last phase's spacing, and never before the last item's label has room.
  const width = Math.max(x - 40, right + 12);
  // Branch route for each branch station: from the project it needs on the main line to the first one that needs it.
  const branches = majorsAll.filter((v) => at[v.id].branch).map((v) => {
    const from = fromOf(v.id);
    const to = toOf(v.id);
    const sx = at[from].x + ST.w / 2;
    const jx = at[to].x - 70;
    const bx = at[v.id].x;
    return { id: v.id, sx, d: `M${sx} ${Y} C${sx + 45} ${Y}, ${sx + 45} ${BY}, ${sx + 95} ${BY} L${jx - 95} ${BY} C${jx - 45} ${BY}, ${jx - 45} ${Y}, ${jx} ${Y}`, bx };
  });
  // The line is as tall as its lowest label needs (a two-line branch label grows with the counter-scale; at 100% it is 332).
  const height = Math.max(BY + 112, Math.ceil(Math.max(...Object.values(at).map((p) => stationLabelBox(p, z).y1))) + 12);
  return { stops, at, branches, width, height, halts, challenges: chAt };
}

// The boxes the line's text occupies, from the same constants the CSS uses (times the counter-scale at zoom z), so a
// test can check nothing overlaps. A marker's name sits above it (stations' labels are below the line); its state note
// sits just below it, unless the notes are collapsed into the preview (below 90%), when `note` is null.
export const CAPTION = { nameH: 15, noteH: 14, gap: 3 };
const markerBoxes = (p, m, z) => {
  const box = (cx, top, w, hh) => ({ x0: cx - w / 2, x1: cx + w / 2, y0: top, y1: top + hh });
  return {
    name: box(p.x + p.capDx, p.y - m.half - m.up - m.nameH, p.capW, m.nameH),
    note: notesCollapsed(z) ? null : box(p.x + p.capDx, p.y + m.half + m.down, p.capW, m.noteH),
  };
};
export const haltCaptionBoxes = (h, z = 1) => markerBoxes(h, capMetrics('halt', z), z);
export const challengeCaptionBoxes = (c, z = 1) => markerBoxes(c, capMetrics('challenge', z), z);
export const haltBox = (h, z = 1) => ({ x0: h.x - haltSize(z) / 2, x1: h.x + haltSize(z) / 2, y0: h.y - haltSize(z) / 2, y1: h.y + haltSize(z) / 2 });
// A diamond's box is the span of the turned square; diamondSquare is the square itself, as drawn.
export const challengeBox = (c, z = 1) => ({ x0: c.x - diaHalf(z), x1: c.x + diaHalf(z), y0: c.y - diaHalf(z), y1: c.y + diaHalf(z) });
export const diamondSquare = (c, z = 1) => ({ x0: c.x - diaSize(z) / 2, x1: c.x + diaSize(z) / 2, y0: c.y - diaSize(z) / 2, y1: c.y + diaSize(z) / 2 });
export const stationBox = (p) => ({ x0: p.x - ST.w / 2, x1: p.x + ST.w / 2, y0: p.y - ST.h / 2, y1: p.y + ST.h / 2 });
// A station's label, measured from the CSS: the name is 23 px tall, the notes 20 px a line with 2 px between lines
// (all times the counter-scale). Notes never wrap. A main-line station has one note line; a branch station has two (its
// state, then "branch from P2") and a wider box, so the whole text always fits and the box is its real height.
export const LABEL = { name: 23, line: 20, gap: 2, w: 180, branchW: 230 };
export const labelWidth = (p, z = 1) => Math.ceil((p.branch ? LABEL.branchW : LABEL.w) * counterScale('stNote', z));
// The label hangs 10 px under its station; when its text is counter-scaled it hangs a little closer (down to 5 px).
// While the notes are shown (90% to 100%) the markers have grown a little, so it hangs that much lower.
export const labelGap = (z = 1) => (notesCollapsed(z) ? Math.max(5, 10 - Math.round((counterScale('stName', z) - 1) * 20)) : 10 + Math.ceil(Math.max((haltSize(z) - HALT) / 2, diaHalf(z) - MARK.challenge.half)));
export const stationLabelBox = (p, z = 1) => {
  const y0 = p.y + ST.h / 2 + labelGap(z);
  const w = labelWidth(p, z);
  return { x0: p.x - w / 2, x1: p.x + w / 2, y0, y1: y0 + LABEL.name * counterScale('stName', z) + (p.branch ? 2 : 1) * (LABEL.gap + LABEL.line * counterScale('stNote', z)) };
};
// A phase label's bottom edge stays 34 px above the line (it rises with the names beside it); its text grows with the counter-scale.
export const phaseLabelBox = (stop, z = 1) => {
  const k = counterScale('phase', z);
  const y1 = Y - 34 - riseAbove(z);
  return { x0: stop.x - 32 * k, x1: stop.x + 32 * k, y0: y1 - 18 * k, y1 };
};
export const noProjectBox = (stop, z = 1) => { const k = counterScale('phase', z); return { x0: stop.x - 36 * k, x1: stop.x + 36 * k, y0: Y + 28, y1: Y + 28 + 20 * k }; };
export const stopBox = (stop) => ({ x0: stop.x - 15, x1: stop.x + 15, y0: Y - 15, y1: Y + 15 });
// "You are here": above a main-line station. A branch station sits right under P3's label, and its own label needs
// two lines, so its bubble goes to the right of the station on the branch row (the pointer turns left).
export const hereWidth = (z = 1) => 110 * counterScale('here', z);
export const hereHeight = (z = 1) => 25 * counterScale('here', z);
export const hereCentre = (p, z = 1) => (p.branch ? p.x + ST.w / 2 + 14 + hereWidth(z) / 2 : p.x);
export const hereTop = (p, z = 1) => (p.branch ? p.y - hereHeight(z) / 2 : p.y - ST.h / 2 - 9 - riseAbove(z) - hereHeight(z));
export const hereBox = (p, z = 1) => ({ x0: hereCentre(p, z) - hereWidth(z) / 2, x1: hereCentre(p, z) + hereWidth(z) / 2, y0: hereTop(p, z), y1: hereTop(p, z) + hereHeight(z) });

// Points along a branch track (the leave curve, the flat run, the rejoin curve), as tiny boxes, for overlap checks.
export function branchBoxes(b, n = 24) {
  const q = b.d.match(/-?\d+(\.\d+)?/g).map(Number);
  const bez = (p0, p1, p2, p3, t) => (1 - t) ** 3 * p0 + 3 * (1 - t) ** 2 * t * p1 + 3 * (1 - t) * t * t * p2 + t ** 3 * p3;
  const out = [];
  for (const o of [0, 8]) {   // the curve that leaves the main line, then the one that rejoins it
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const px = bez(q[o], q[o + 2], q[o + 4], q[o + 6], t);
      const py = bez(q[o + 1], q[o + 3], q[o + 5], q[o + 7], t);
      out.push({ x0: px - 5, x1: px + 5, y0: py - 5, y1: py + 5 });
    }
  }
  return out;
}

// Zoom, in percent. Fit is the default and is not stored; a chosen zoom is kept in prefs.projZoom, clamped on restore.
export const ZOOM = { min: 50, max: 200, step: 10, fitMin: 70 };
export const clampZoom = (n) => Math.max(ZOOM.min, Math.min(ZOOM.max, Math.round(n)));
// What is stored comes back as a clamped whole number, or null (Fit) for anything that is not a finite number.
export const restoreZoom = (v) => (typeof v === 'number' && Number.isFinite(v) ? clampZoom(v) : null);
// Fit: scale to the available width, never above 100% and never below the readable floor.
export const fitZoom = (avail, width) => (avail > 0 && width > 0 ? Math.max(ZOOM.fitMin, Math.min(100, Math.floor((avail / width) * 100))) : 100);
export const stepZoom = (current, dir) => clampZoom(Math.round(current / ZOOM.step) * ZOOM.step + dir * ZOOM.step);

// Fit with the counter-scale: the layout widens a little as the zoom drops (names get bigger on the stage), so Fit is the
// largest whole percent, from 100 down to the readable floor, whose scaled line still fits the width.
export const fitZoomFor = (avail, widthAt) => {
  if (!(avail > 0)) return 100;
  for (let pct = 100; pct > ZOOM.fitMin; pct--) if ((pct / 100) * widthAt(pct / 100) <= avail) return pct;
  return ZOOM.fitMin;
};

// Touch targets (P0-3). Every item's hit area is its own marker padded with invisible room, at least HIT_MIN screen
// pixels square (HIT_MIN / z stage pixels). It never meets another item's marker, caption or label, and stays inside
// the line. The padding goes up first (nothing interactive lies above the main line); a halt's or a diamond's padding
// downward stops at the station labels. If a pair leaves too little room, the area is shrunk symmetrically to the
// largest size that does not touch, and `shrunk` says so.
export const HIT_MIN = 44;
const meets = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
export function itemRegions(out, z = 1) {
  const regs = [];
  for (const [id, p] of Object.entries(out.at)) regs.push({ id, kind: 'station', marker: stationBox(p), caps: [stationLabelBox(p, z)] });
  for (const [id, h] of Object.entries(out.halts)) { const c = haltCaptionBoxes(h, z); regs.push({ id, kind: 'halt', marker: haltBox(h, z), caps: [c.name, c.note].filter(Boolean) }); }
  for (const [id, c] of Object.entries(out.challenges)) { const b = challengeCaptionBoxes(c, z); regs.push({ id, kind: 'challenge', marker: challengeBox(c, z), caps: [b.name, b.note].filter(Boolean) }); }
  return regs;
}
export function hitAreas(out, z = 1) {
  const regs = itemRegions(out, z);
  const need = HIT_MIN / z;
  const res = {};
  for (const r of regs) {
    const m = r.marker;
    if (r.kind === 'station') { res[r.id] = { ...m, shrunk: false }; continue; }
    const cx = (m.x0 + m.x1) / 2;
    const cy = (m.y0 + m.y1) / 2;
    const w = Math.max(m.x1 - m.x0, need);
    const h = Math.max(m.y1 - m.y0, need);
    const foreign = regs.filter((o) => o.id !== r.id).flatMap((o) => [o.marker, ...o.caps]);
    const inX = (f, x0, x1) => f.x0 < x1 && x0 < f.x1;
    const inY = (f, y0, y1) => f.y0 < y1 && y0 < f.y1;
    // The room each way: to the nearest foreign box in that direction (within the area's span), or the line's edge.
    const room = (dir, x0, x1, y0, y1) => {
      let lim;
      if (dir === 'down') { lim = out.height - m.y1; for (const f of foreign) if (inX(f, x0, x1) && f.y0 >= m.y1 - 0.01) lim = Math.min(lim, f.y0 - m.y1 - 0.5); }
      if (dir === 'up') { lim = m.y0; for (const f of foreign) if (inX(f, x0, x1) && f.y1 <= m.y0 + 0.01) lim = Math.min(lim, m.y0 - f.y1 - 0.5); }
      if (dir === 'right') { lim = out.width - m.x1; for (const f of foreign) if (inY(f, y0, y1) && f.x0 >= m.x1 - 0.01) lim = Math.min(lim, f.x0 - m.x1 - 0.5); }
      if (dir === 'left') { lim = m.x0; for (const f of foreign) if (inY(f, y0, y1) && f.x1 <= m.x0 + 0.01) lim = Math.min(lim, m.x0 - f.x1 - 0.5); }
      return Math.max(0, lim);
    };
    const extX = (w - (m.x1 - m.x0));
    const extY = (h - (m.y1 - m.y0));
    // The rows to test the horizontal room against are the marker's own; the columns for the vertical room are the padded width.
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const down = Math.min(extY / 2, room('down', x0, x1));
    const up = Math.min(extY - down, room('up', x0, x1));
    const right = Math.min(extX / 2, room('right', x0, x1, m.y0, m.y1));
    const left = Math.min(extX - right, room('left', x0, x1, m.y0, m.y1));
    let rect = { x0: m.x0 - left, x1: m.x1 + right, y0: m.y0 - up, y1: m.y1 + down, shrunk: false };
    if (up + down < extY - 1e-9 || left + right < extX - 1e-9) {
      // Not enough room for the full size: shrink symmetrically to the largest area that fits.
      const sy = Math.min(extY / 2, room('down', x0, x1), room('up', x0, x1));
      const sx = Math.min(extX / 2, room('right', x0, x1, m.y0, m.y1), room('left', x0, x1, m.y0, m.y1));
      rect = { x0: m.x0 - sx, x1: m.x1 + sx, y0: m.y0 - sy, y1: m.y1 + sy, shrunk: true };
    }
    res[r.id] = rect;
  }
  return res;
}

// Where a preview goes (it is drawn in a portal on the page, position: fixed, so no scroller or card can clip it). Below the
// trigger by default; above it when there is no room below; centred on the trigger and clamped so it is always at least
// `margin` px inside the viewport. If it fits neither side (a very short window), it takes the side with more room and
// is clamped, and its max-height in the CSS keeps it on screen.
export const PREVIEW_MARGIN = 8;
export function placePreview(trigger, size, vp, margin = PREVIEW_MARGIN, gap = 8) {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const w = Math.min(size.width, vp.width - 2 * margin);
  const h = Math.min(size.height, vp.height - 2 * margin);
  const roomBelow = vp.height - margin - (trigger.bottom + gap);
  const roomAbove = trigger.top - gap - margin;
  const above = roomBelow < h && (roomAbove >= h || roomAbove > roomBelow);
  const top = above ? trigger.top - gap - h : trigger.bottom + gap;
  const left = (trigger.left + trigger.right) / 2 - w / 2;
  return { left: clamp(left, margin, vp.width - margin - w), top: clamp(top, margin, vp.height - margin - h), side: above ? 'above' : 'below', width: w, height: h };
}
