// The transit line's geometry, computed from the data and kept free of React so tests can check it.
// Each phase is a stop, each major project a station after its phase's stop. A second major in the same phase
// goes on a branch under the first; the branch leaves after the project it needs and rejoins before the first
// project that needs it (P2 to P4 to P5). Mini-projects are halts on the main line, never stations.
export const Y = 110;           // the main track
export const BY = 220;          // the branch track
export const ST = { w: 64, h: 46 };
export const HALT = 26;         // a halt is a rounded square this many pixels wide

function layoutMajors(views, phases, deps) {
  let x = 70;
  const stops = [];
  const at = {};
  for (const ph of phases) {
    stops.push({ phase: ph, x });
    const here = views.filter((v) => v.phase === ph.id);
    if (!here.length) { x += 170; continue; }
    x += 110;
    const [main, ...rest] = here;
    at[main.id] = { x, y: Y, branch: false };
    for (const b of rest) at[b.id] = { x, y: BY, branch: true };
    x += 150;
  }
  const width = x - 40;
  // Branch route for each branch station: from the project it needs on the main line to the first one that needs it.
  const branches = views.filter((v) => at[v.id].branch).map((v) => {
    const from = deps.filter((d) => d.to === v.id && !at[d.from].branch).map((d) => d.from).pop();
    const to = deps.filter((d) => d.from === v.id).map((d) => d.to)[0];
    const sx = at[from].x + ST.w / 2;
    const jx = at[to].x - 70;
    const bx = at[v.id].x;
    return { id: v.id, sx, d: `M${sx} ${Y} C${sx + 45} ${Y}, ${sx + 45} ${BY}, ${sx + 95} ${BY} L${jx - 95} ${BY} C${jx - 45} ${BY}, ${jx - 45} ${Y}, ${jx} ${Y}`, bx };
  });
  return { stops, at, branches, width, height: BY + 112 };
}

// Majors are laid out exactly as before. Each mini-project then gets a halt on the main line, between its phase's
// stop and the phase's major station, or where the station would be when the phase has none. A halt moves nothing.
export function layout(views, phases, deps) {
  const majors = views.filter((v) => v.kind !== 'mini');
  const base = layoutMajors(majors, phases, deps);
  const halts = {};
  for (const v of views.filter((x) => x.kind === 'mini')) {
    const st = base.stops.find((s) => s.phase.id === v.phase);
    if (!st) continue;
    // With a major in the phase, the halt sits just after the stop (the gap to the station is 100 px). Without one,
    // it sits at the midpoint to the next phase stop, so it clearly belongs to its own phase.
    const i = base.stops.indexOf(st);
    const mid = i + 1 < base.stops.length ? (st.x + base.stops[i + 1].x) / 2 : st.x + 85;
    // Beside a station the caption is narrow and tucked left so it stops short of the station (100 px of room).
    const beside = majors.some((m) => m.phase === v.phase);
    halts[v.id] = { x: beside ? st.x + 42 : mid, y: Y, capW: beside ? 76 : 92, capDx: beside ? -14 : 0 };
  }
  return { ...base, halts };
}

// The boxes the line's text occupies, from the same constants the CSS uses, so a test can check nothing overlaps.
// A halt's name sits above the square (stations' labels are below the line); its state note sits just below it.
export const CAPTION = { nameH: 15, noteH: 14, gap: 3 };
export const haltCaptionBoxes = (h) => {
  const box = (cx, top, w, hh) => ({ x0: cx - w / 2, x1: cx + w / 2, y0: top, y1: top + hh });
  return {
    name: box(h.x + h.capDx, h.y - HALT / 2 - CAPTION.gap - CAPTION.nameH, h.capW, CAPTION.nameH),
    note: box(h.x + h.capDx, h.y + HALT / 2 + CAPTION.gap, h.capW, CAPTION.noteH),
  };
};
export const stationLabelBox = (p) => ({ x0: p.x - 90, x1: p.x + 90, y0: p.y + ST.h / 2 + 10, y1: p.y + ST.h / 2 + 50 });
export const phaseLabelBox = (stop) => ({ x0: stop.x - 32, x1: stop.x + 32, y0: Y - 52, y1: Y - 34 });
export const hereBox = (p) => ({ x0: p.x - 55, x1: p.x + 55, y0: p.y - ST.h / 2 - 34, y1: p.y - ST.h / 2 - 9 });
