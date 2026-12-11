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
// Horizontal room, in pixels between centres, that each neighbouring pair needs. The first two are the original
// spacing (a stop to its station, a station to the next stop); a phase with nothing in it is 170 wide.
const GAP = { stopToStation: 110, stationToStop: 150, emptyPhase: 170, stopToMark: 50, stopToMarkNoProject: 92, markPad: 8, markToStop: 28 };
const BRANCH_CLEAR = 40;        // where the branch curve leaves or joins the main line: nothing hangs below within this

function sequence(views, challenges, phase) {
  const minis = views.filter((v) => v.kind === 'mini' && v.phase === phase.id);
  const majors = views.filter((v) => v.kind !== 'mini' && v.phase === phase.id);
  const chs = challenges.filter((c) => c.phase === phase.id);
  return { minis, majors, chs };
}

export function layout(views, phases, deps, challenges = []) {
  const majorsAll = views.filter((v) => v.kind !== 'mini');
  // Which majors are on a branch, where each leaves the main line and which main-line project it rejoins.
  const branchIds = new Set();
  for (const ph of phases) majorsAll.filter((v) => v.phase === ph.id).slice(1).forEach((v) => branchIds.add(v.id));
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
    const { minis, majors, chs } = sequence(views, challenges, ph);
    if (!minis.length && !majors.length && !chs.length) { x += GAP.emptyPhase; continue; }
    let prev = { x, kind: 'stop', half: 0 };
    const place = (kind, id) => {
      const m = MARK[kind];
      let dx;
      if (prev.kind === 'stop') dx = kind === 'major' ? GAP.stopToStation : (!minis.length && !majors.length ? GAP.stopToMarkNoProject : GAP.stopToMark);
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
    for (const v of minis) {
      const cx = place('halt', v.id);
      halts[v.id] = { x: cx, y: Y, capW: MARK.halt.capW, capDx: 0 };
      prev = { x: cx, kind: 'halt', half: MARK.halt.capW / 2, low: MARK.halt.capW / 2 };
    }
    const [main, ...rest] = majors;
    if (main) {
      const cx = place('major', main.id);
      at[main.id] = { x: cx, y: Y, branch: false };
      for (const b of rest) at[b.id] = { x: cx, y: BY, branch: true };
      if (leaves.has(main.id)) zones.push([cx + ST.w / 2 - 2, cx + ST.w / 2 + BRANCH_CLEAR]);
      prev = { x: cx, kind: 'major', half: ST.w / 2, low: ST.w / 2 };
    }
    for (const c of chs) {
      const cx = place('challenge', c.id);
      chAt[c.id] = { x: cx, y: Y, capW: MARK.challenge.capW, capDx: 0 };
      prev = { x: cx, kind: 'challenge', half: MARK.challenge.capW / 2, low: MARK.challenge.capW / 2 };
    }
    x = prev.x + (prev.kind === 'major' ? GAP.stationToStop : prev.half + GAP.markToStop);
    right = Math.max(right, prev.x + (prev.kind === 'major' ? 90 : prev.half));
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
  return { stops, at, branches, width, height: BY + 112, halts, challenges: chAt };
}

// The boxes the line's text occupies, from the same constants the CSS uses, so a test can check nothing overlaps.
// A marker's name sits above it (stations' labels are below the line); its state note sits just below it.
export const CAPTION = { nameH: 15, noteH: 14, gap: 3 };
const markerBoxes = (p, m) => {
  const box = (cx, top, w, hh) => ({ x0: cx - w / 2, x1: cx + w / 2, y0: top, y1: top + hh });
  return {
    name: box(p.x + p.capDx, p.y - m.half - m.up - m.nameH, p.capW, m.nameH),
    note: box(p.x + p.capDx, p.y + m.half + m.down, p.capW, m.noteH),
  };
};
export const haltCaptionBoxes = (h) => markerBoxes(h, MARK.halt);
export const challengeCaptionBoxes = (c) => markerBoxes(c, MARK.challenge);
export const haltBox = (h) => ({ x0: h.x - HALT / 2, x1: h.x + HALT / 2, y0: h.y - HALT / 2, y1: h.y + HALT / 2 });
export const challengeBox = (c) => ({ x0: c.x - MARK.challenge.half, x1: c.x + MARK.challenge.half, y0: c.y - MARK.challenge.half, y1: c.y + MARK.challenge.half });
export const stationBox = (p) => ({ x0: p.x - ST.w / 2, x1: p.x + ST.w / 2, y0: p.y - ST.h / 2, y1: p.y + ST.h / 2 });
// A station's label, measured from the CSS: the name is 23 px tall, the notes 20 px a line with 2 px between lines.
// Notes never wrap. A main-line station has one note line; a branch station has two (its state, then "branch from P2")
// and a wider box, so the whole text always fits and the box is its real height.
export const LABEL = { name: 23, line: 20, gap: 2, w: 180, branchW: 230 };
export const labelWidth = (p) => (p.branch ? LABEL.branchW : LABEL.w);
export const stationLabelBox = (p) => {
  const y0 = p.y + ST.h / 2 + 10;
  return { x0: p.x - labelWidth(p) / 2, x1: p.x + labelWidth(p) / 2, y0, y1: y0 + LABEL.name + (p.branch ? 2 : 1) * (LABEL.gap + LABEL.line) };
};
export const phaseLabelBox = (stop) => ({ x0: stop.x - 32, x1: stop.x + 32, y0: Y - 52, y1: Y - 34 });
export const noProjectBox = (stop) => ({ x0: stop.x - 38, x1: stop.x + 38, y0: Y + 28, y1: Y + 48 });
export const stopBox = (stop) => ({ x0: stop.x - 15, x1: stop.x + 15, y0: Y - 15, y1: Y + 15 });
// "You are here": above a main-line station. A branch station sits right under P3's label, and its own label needs
// two lines, so its bubble goes to the right of the station on the branch row (the pointer turns left).
export const hereCentre = (p) => (p.branch ? p.x + ST.w / 2 + 14 + 55 : p.x);
export const hereTop = (p) => (p.branch ? p.y - 12.5 : p.y - ST.h / 2 - 34);
export const hereBox = (p) => ({ x0: hereCentre(p) - 55, x1: hereCentre(p) + 55, y0: hereTop(p), y1: hereTop(p) + 25 });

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
