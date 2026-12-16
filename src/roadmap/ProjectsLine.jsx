import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { dailyHistory, projectDependencies, challengeNote, challengePreview } from './logic';
import { Chip } from './ui';
import { layout, hereTop, hereCentre, labelWidth, stationLabelBox, haltBox, diamondSquare, stationBox, haltCaptionBoxes, challengeCaptionBoxes, phaseLabelBox, hitAreas, placePreview, scaleSet, Y, ST, ZOOM, fitZoomFor, restoreZoom, stepZoom } from './projectsLayout';
import { STATE_UI, CHALLENGE_GLYPH, stateLabel, stationNote, haltNote, progressBar, itemLabel, focusTarget, NAV_KEYS, PREVIEW_ID, describedBy, previewReduce, previewOwner, PREVIEW_START } from './lineModel';
import { update } from './store';
import s from './Projects.module.css';

export { STATE_UI, CHALLENGE_GLYPH, stateLabel };

// The preview is drawn in a portal on the page (position: fixed, above every other layer), so no scroller, card or panel can
// clip or cover it, and it needs no zoom scaling. It is real text with a stable id, and the item it describes points at it
// (aria-describedby) only while it is shown. It is placed from the item's on-screen rectangle (below, else above, always
// inside the window), follows scrolling, resizing and zoom while open, and closes if its item scrolls out of view or on Escape.
function PreviewPortal({ id, scrollerRef, dep, onClose, children }) {
  const box = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [pos, setPos] = useState(null);
  useLayoutEffect(() => {
    const sc = scrollerRef.current;
    const place = () => {
      const el = sc?.querySelector(`[data-station="${id}"]`);
      if (!el || !box.current) return;
      // The item's rectangle is its button plus its caption, which hangs outside the button.
      const rects = [el, ...el.querySelectorAll('span')].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0);
      const r = { left: Math.min(...rects.map((q) => q.left)), top: Math.min(...rects.map((q) => q.top)), right: Math.max(...rects.map((q) => q.right)), bottom: Math.max(...rects.map((q) => q.bottom)) };
      const v = sc.getBoundingClientRect();
      if (r.right <= v.left || r.left >= v.right || r.bottom <= v.top || r.top >= v.bottom) { closeRef.current(); return; }
      const b = box.current.getBoundingClientRect();
      setPos(placePreview(r, { width: b.width, height: b.height }, { width: window.innerWidth, height: window.innerHeight }));
    };
    const esc = (e) => { if (e.key === 'Escape') closeRef.current(); };
    place();
    sc?.addEventListener('scroll', place);
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    window.addEventListener('keydown', esc);
    return () => { sc?.removeEventListener('scroll', place); window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place); window.removeEventListener('keydown', esc); };
  }, [id, dep, scrollerRef]);
  return createPortal(
    <div ref={box} id={PREVIEW_ID} className={s.preview} style={{ left: pos ? pos.left : 0, top: pos ? pos.top : 0, visibility: pos ? 'visible' : 'hidden' }} role="tooltip">{children}</div>,
    document.body,
  );
}

function PreviewBody({ v }) {
  const needs = v.missing;
  return (
    <>
      <p className={s.pvTitle}>{v.id} · {v.project.name}</p>
      <p className={s.pvLine}>{stateLabel(v)}{v.isNext ? ' · you are here' : ''}</p>
      {v.startable === false && <p className={s.pvLine}>Not ready: {v.startableReason}</p>}
      <p className={s.pvLine}>Required {v.requiredMet}/{v.required.length} · Deliverables {v.deliverablesDone}/{v.deliverablesTotal}</p>
      {needs.length > 0 && <p className={s.pvLine}>{v.state === 'held' ? 'Counts once' : 'Needs'} {needs.slice(0, 4).join(', ')}{needs.length > 4 ? ` +${needs.length - 4}` : ''}</p>}
      <p className={s.pvHint}>Click for details</p>
    </>
  );
}

// A challenge's preview: title, type, minutes, state, attempts, best after. Never any reference content.
function ChallengeBody({ it }) {
  const [title, ...lines] = challengePreview(it);
  return (
    <>
      <p className={s.pvTitle}>{title}</p>
      {lines.map((l) => <p key={l} className={s.pvLine}>{l}</p>)}
      <p className={s.pvHint}>Practice only, it never counts. Click to open</p>
    </>
  );
}

// The positions inside an item's one button: its marker and captions are drawn at their stage positions, relative to the
// button's own (hit area) box.
const inBox = (r, hit) => ({ left: r.x0 - hit.x0, top: r.y0 - hit.y0, width: r.x1 - r.x0, height: r.y1 - r.y0 });
const hitBox = (hit) => ({ left: hit.x0, top: hit.y0, width: hit.x1 - hit.x0, height: hit.y1 - hit.y0 });
const capStyle = (cap, p, hit) => ({ left: (cap.x0 + cap.x1) / 2 - hit.x0, width: p.capW, top: cap.y0 - hit.y0, height: cap.y1 - cap.y0 });
// The thin bar inside an in-progress marker: its fill is the share of deliverables ticked.
const Bar = ({ v, small }) => {
  const b = progressBar(v);
  return b ? <span className={small ? `${s.pbar} ${s.pbarSmall}` : s.pbar} aria-hidden="true"><span style={{ width: `${b.fill}%` }} /></span> : null;
};

// One control per item: the marker and its caption are children of a single button, so there is one tab stop, one
// accessible name, one focus state, and a click on either opens the same place. The caption text is hidden from the
// accessibility tree by the button's own name (aria-label), never by a second control.
// A mini-project halt: a small rounded square on the main line, with the same states, preview and click as a station.
export function Halt({ it, p, hit, z, selected, openItem, onKey, pv, shown }) {
  const v = it.v;
  const cap = haltCaptionBoxes(p, z);
  return (
    <button type="button" data-station={v.id} data-group={it.group || undefined} className={`${s.item} ${selected ? s.isSelected : ''}`} style={hitBox(hit)}
      onClick={() => openItem('p', v.id)} onKeyDown={(e) => onKey(e, v.id)} onMouseEnter={() => pv('enter', v.id)} onMouseLeave={() => pv('leave', v.id)} onFocus={() => pv('focus', v.id)} onBlur={() => pv('blur', v.id)}
      aria-current={selected ? 'true' : undefined} aria-describedby={describedBy(shown, v.id)} aria-label={itemLabel(it)}>
      <span className={`${s.station} ${s.halt} ${s[`st_${v.state}`]} ${selected ? s.isSelected : ''}`} style={inBox(haltBox(p, z), hit)}>{v.id}<Bar v={v} small /></span>
      <span className={`${s.haltLbl} ${s.chLbl} ${s.haltName}`} style={capStyle(cap.name, p, hit)}>{it.short}</span>
      {cap.note && <span className={`${s.haltLbl} ${s.chLbl} ${s.haltNote}`} style={capStyle(cap.note, p, hit)}>{haltNote(v)}</span>}
    </button>
  );
}

// A practice challenge: a diamond on the main line in its own phase. Click opens the challenge drawer (?h=).
export function Mark({ it, p, hit, z, selected, openItem, onKey, pv, shown }) {
  const cap = challengeCaptionBoxes(p, z);
  return (
    <button type="button" data-station={it.id} data-group={it.group || undefined} className={`${s.item} ${selected ? s.isSelected : ''}`} style={hitBox(hit)}
      onClick={() => openItem(it.destination.kind, it.destination.id)} onKeyDown={(e) => onKey(e, it.id)} onMouseEnter={() => pv('enter', it.id)} onMouseLeave={() => pv('leave', it.id)} onFocus={() => pv('focus', it.id)} onBlur={() => pv('blur', it.id)}
      aria-current={selected ? 'true' : undefined} aria-describedby={describedBy(shown, it.id)} aria-label={itemLabel(it)}>
      <span className={`${s.station} ${s.chDia} ${s[`ch_${it.state}`]} ${selected ? s.isSelected : ''}`} style={inBox(diamondSquare(p, z), hit)}>
        <span className={s.chTxt}>{it.id}</span>
      </span>
      <span className={`${s.haltLbl} ${s.chLbl} ${s.haltName}`} style={capStyle(cap.name, p, hit)}>{it.short}</span>
      {cap.note && <span className={`${s.haltLbl} ${s.chLbl} ${s.haltNote}`} style={capStyle(cap.note, p, hit)}>{challengeNote(it)}</span>}
    </button>
  );
}

// A major project's station, with its label under it, as one control.
export function Station({ it, p, z, deps, selected, openItem, onKey, pv, shown }) {
  const v = it.v;
  const hit = stationBox(p);
  const lab = stationLabelBox(p, z);
  return (
    <button type="button" data-station={v.id} data-group={it.group || undefined} className={`${s.item} ${selected ? s.isSelected : ''}`} style={hitBox(hit)}
      onClick={() => openItem('p', v.id)} onKeyDown={(e) => onKey(e, v.id)} onMouseEnter={() => pv('enter', v.id)} onMouseLeave={() => pv('leave', v.id)} onFocus={() => pv('focus', v.id)} onBlur={() => pv('blur', v.id)}
      aria-current={selected ? 'true' : undefined} aria-describedby={describedBy(shown, v.id)} aria-label={itemLabel(it)}>
      <span className={`${s.station} ${s[`st_${v.state}`]} ${v.isNext ? s.isNext : ''} ${selected ? s.isSelected : ''}`} style={inBox(hit, hit)}>{v.id}<Bar v={v} /></span>
      <span className={s.stLbl} style={{ left: p.x - hit.x0, top: lab.y0 - hit.y0, width: labelWidth(p, z) }}>
        <span className={s.stLblName}>{it.short}</span>
        <span className={s.stLblNote}>{stationNote(v)}</span>
        {p.branch && <span className={s.stLblNote}>branch from {deps.filter((d) => d.to === v.id).map((d) => d.from).join(', ')}</span>}
      </span>
    </button>
  );
}

// The scroller's inner padding (see .scroller in the CSS): room so a focus ring at the line's edge is never clipped.
const SCROLL_PAD = { x: 12, y: 8 };

function ZoomBar({ pct, fit, onStep, onFit }) {
  return (
    <div className={s.zoomBar} role="group" aria-label="Zoom the line">
      <button type="button" className={s.zoomBtn} onClick={() => onStep(-1)} disabled={pct <= ZOOM.min} aria-label="Zoom out">−</button>
      <span className={s.zoomPct} role="status" aria-label={`Zoom ${pct} percent${fit ? ', fitted to the width' : ''}`}>{pct}%</span>
      <button type="button" className={s.zoomBtn} onClick={() => onStep(1)} disabled={pct >= ZOOM.max} aria-label="Zoom in">+</button>
      <button type="button" className={`${s.zoomBtn} ${s.zoomFit}`} onClick={onFit} aria-pressed={fit} aria-label="Fit the line to the width">Fit</button>
    </div>
  );
}

function Track({ ctx, items, selectedProject, selectedChallenge }) {
  const { openItem } = ctx;
  const views = useMemo(() => items.filter((it) => it.kind !== 'challenge').map((it) => it.v), [items]);
  const itemOf = useMemo(() => new Map(items.map((it) => [it.id, it])), [items]);
  const chs = useMemo(() => items.filter((it) => it.kind === 'challenge'), [items]);
  const deps = useMemo(() => projectDependencies(ctx.idx), [ctx.idx]);
  const [pvState, pvDispatch] = useReducer(previewReduce, PREVIEW_START);
  const pv = (type, id) => pvDispatch({ type, id });
  const shownId = previewOwner(pvState);
  // Zoom: Fit (the default, not stored) scales to the width; a chosen zoom is kept in prefs.projZoom and clamped on restore.
  const scroller = useRef(null);
  const [avail, setAvail] = useState(null);
  const chosen = restoreZoom(ctx.progress.prefs.projZoom);
  // The labels are counter-scaled below 100%, so the line widens a little as the zoom drops: Fit is the largest zoom whose line fits.
  const phases = ctx.idx.phases;
  const fitPct = useMemo(() => (avail === null ? 100 : fitZoomFor(avail, (zz) => layout(views, phases, deps, chs, zz).width)), [avail, views, phases, deps, chs]);
  const pct = chosen ?? fitPct;
  const z = pct / 100;
  const L = useMemo(() => layout(views, phases, deps, chs, z), [views, phases, deps, chs, z]);
  const hits = useMemo(() => hitAreas(L, z), [L, z]);
  const K = scaleSet(z);
  const next = views.find((v) => v.isNext);
  const nextPos = next ? L.at[next.id] : null;
  const lastX = Math.max(...Object.values(L.at).map((p) => p.x));
  // The blue stretch runs to your position; a branch station colours the main line up to where the branch leaves.
  const reached = !next ? lastX : nextPos.branch ? L.branches.find((b) => b.id === next.id).sx : nextPos.x;
  const branchDone = (id) => { const v = views.find((x) => x.id === id); return v.isNext || v.state === 'counts' || v.state === 'active'; };
  const setZoom = (n) => update((d) => { if (n === null) delete d.prefs.projZoom; else d.prefs.projZoom = n; });
  // Open scrolled to your position; when the line overflows, fade the cut edges and offer scroll buttons.
  const [edges, setEdges] = useState({ left: false, right: false });
  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
    setAvail(el.clientWidth - 2 * SCROLL_PAD.x);
  };
  useLayoutEffect(() => { measure(); }, []);
  // A zoom change keeps the middle of the view where it was.
  const prevZ = useRef(z);
  useEffect(() => {
    const el = scroller.current;
    if (el && prevZ.current !== z) el.scrollLeft = Math.max(0, (el.scrollLeft + el.clientWidth / 2) * (z / prevZ.current) - el.clientWidth / 2);
    prevZ.current = z;
    measure();
  }, [z]);
  const ready = avail !== null;
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, reached * z - el.clientWidth / 2);
    measure();
    const ro = new ResizeObserver(measure);
    if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [reached, ready]);
  const scrollBy = (dir) => scroller.current?.scrollBy({ left: dir * Math.max(240, scroller.current.clientWidth * 0.6), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // Arrow keys visit every item once, in the order a learner meets them (phase, mini-project, major project, challenge);
  // Home and End jump to the first and last, scrolling it into view; Escape dismisses a preview that is showing.
  const order = items.map((it) => it.id); // practicalItems is already in that order
  const onKey = (e, id) => {
    if (e.key === 'Escape') { pvDispatch({ type: 'escape' }); return; }
    if (!NAV_KEYS.includes(e.key)) return;
    e.preventDefault();
    const to = focusTarget(order, id, e.key);
    const el = to && scroller.current?.querySelector(`[data-station="${to}"]`);
    if (!el) return;
    el.focus();
    if (e.key === 'Home' || e.key === 'End') el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'auto' });
  };
  const onRegionKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') { e.preventDefault(); setZoom(stepZoom(pct, 1)); }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); setZoom(stepZoom(pct, -1)); }
    else if (e.key === '0') { e.preventDefault(); setZoom(null); }
  };
  const hv = shownId && itemOf.get(shownId);
  const scale = { '--k-stname': K.stName, '--k-stnote': K.stNote, '--k-name': K.name, '--k-note': K.note, '--k-phase': K.phase, '--k-here': K.here, '--k-hid': K.haltId, '--k-chid': K.chId };
  const arrowTop = Math.round(Y * z) + SCROLL_PAD.y;
  return (
    <div className={s.trackWrap}>
    <div className={s.zoomRow}><ZoomBar pct={pct} fit={chosen === null} onStep={(d) => setZoom(stepZoom(pct, d))} onFit={() => setZoom(null)} /></div>
    <div className={`${s.scrollArea} ${edges.left ? s.fadeL : ''} ${edges.right ? s.fadeR : ''}`}>
    {edges.left && <button type="button" className={`${s.scrollBtn} ${s.scrollL}`} style={{ top: arrowTop }} onClick={() => scrollBy(-1)} aria-label="Scroll the line left">‹</button>}
    {edges.right && <button type="button" className={`${s.scrollBtn} ${s.scrollR}`} style={{ top: arrowTop }} onClick={() => scrollBy(1)} aria-label="Scroll the line right">›</button>}
    <div ref={scroller} className={s.scroller} onScroll={measure} onKeyDown={onRegionKey} role="region" aria-label="Project journey, phase by phase. Scroll sideways to see it all; use the arrow keys to move between projects and challenges, Home and End to jump to the first and last, and plus, minus and zero to zoom." tabIndex={0}>
      <div className={s.stageBox} style={{ width: L.width * z, height: L.height * z }}>
      <div className={s.stage} style={{ width: L.width, height: L.height, transform: `scale(${z})`, transformOrigin: '0 0', margin: 0, ...scale }}>
        <svg className={s.svg} width={L.width} height={L.height} aria-hidden="true">
          {L.branches.map((b) => <path key={b.id} d={b.d} className={branchDone(b.id) ? s.trackDone : s.track} />)}
          <line x1={L.stops[0].x} y1={Y} x2={lastX} y2={Y} className={s.track} />
          <line x1={L.stops[0].x} y1={Y} x2={reached} y2={Y} className={s.trackDone} />
          {L.stops.map((st) => <circle key={st.phase.id} cx={st.x} cy={Y} r={15} className={st.x <= reached ? s.stopDone : s.stop} />)}
        </svg>
        {L.stops.map((st) => (
          <div key={st.phase.id}>
            <span className={s.phaseLbl} style={{ left: st.x, top: phaseLabelBox(st, z).y0 }} title={st.phase.name}>Phase {st.phase.id}</span>
            {!items.some((it) => it.phase === st.phase.id && it.kind !== 'challenge') && <span className={s.noProj} style={{ left: st.x, top: Y + 28 }}>no project</span>}
          </div>
        ))}
        {items.map((it) => {
          if (it.kind === 'challenge') return <Mark key={it.id} it={it} p={L.challenges[it.id]} hit={hits[it.id]} z={z} selected={selectedChallenge === it.id} openItem={openItem} onKey={onKey} pv={pv} shown={hv ? hv.id : null} />;
          const v = it.v;
          if (v.kind === 'mini') return <Halt key={v.id} it={it} p={L.halts[v.id]} hit={hits[v.id]} z={z} selected={selectedProject === v.id} openItem={openItem} onKey={onKey} pv={pv} shown={hv ? hv.id : null} />;
          const p = L.at[v.id];
          return (
            <div key={v.id}>
              {v.isNext && <span className={`${s.here} ${p.branch ? s.hereSide : ''} ${v.state === 'held' ? s.hereHeld : ''}`} style={{ left: hereCentre(p, z), top: hereTop(p, z) }}>You are here</span>}
              <Station it={it} p={p} z={z} deps={deps} selected={selectedProject === v.id} openItem={openItem} onKey={onKey} pv={pv} shown={hv ? hv.id : null} />
            </div>
          );
        })}
      </div>
      </div>
    </div>
    {hv && <PreviewPortal id={hv.id} scrollerRef={scroller} dep={`${pct}|${L.width}`} onClose={() => pvDispatch({ type: 'escape' })}>{hv.kind === 'challenge' ? <ChallengeBody it={hv} /> : <PreviewBody v={hv.v} />}</PreviewPortal>}
    </div>
    </div>
  );
}

// The key: what every element of the line means, drawn with the line's own shapes.
function Key({ halts, challenges }) {
  const items = [
    [s.kTrackDone, 'Track behind you: the suggested order, coloured up to where you are'],
    [s.kTrack, 'Track ahead'],
    [s.kStop, 'Phase stop (a phase with no project says so)'],
    ...(halts ? [[s.kHalt, 'Mini-project halt: a short practice project on the main line, not a station']] : []),
    ...(challenges ? [[s.kChallenge, 'Practice challenge: a timed self-study task in its phase. Optional, it never counts and never locks anything']] : []),
    [s.kBranch, 'Branch: a project that needs an earlier one and feeds a later one (P4 needs P2, and P5 needs P4)'],
    [s.kNext, 'You are here: your next project'],
    [s.kReady, 'Ready to start'],
    [s.kActive, 'In progress: the bar under the number fills as deliverables are ticked'],
    [s.kLocked, 'Locked: its prerequisites are not done'],
    [s.kHeld, "Held: delivered, but doesn't count until its prerequisites are done"],
    [s.kCounts, 'Counts: delivered with every prerequisite done'],
  ];
  return (
    <ul className={s.key} aria-label="What the transit line shows">
      {items.map(([cls, text]) => <li key={text}><span className={`${s.kSw} ${cls}`} aria-hidden="true" />{text}</li>)}
    </ul>
  );
}

// My focus, as in the mockup: the next project's open deliverables, or what blocks it.
function Focus({ ctx, views, stateOf }) {
  const { idx, progress, openItem } = ctx;
  const v = views.find((x) => x.isNext);
  if (!v) return <section className={s.panel} aria-labelledby="pf-h"><h2 id="pf-h" className={s.panelH}>My focus</h2><p className={s.muted}>Every project counts. Your portfolio is complete.</p></section>;
  const blockers = v.missing;
  const open = v.openDeliverables;
  return (
    <section className={s.panel} aria-labelledby="pf-h">
      <h2 id="pf-h" className={s.panelH}>My focus <span className={s.panelSub}>· {v.id}</span></h2>
      {(v.state === 'held' || v.state === 'locked') ? (
        <>
          <p className={s.muted}>{v.state === 'held' ? `Your ${v.id} delivery counts once these are done:` : `${v.id} opens once these are done:`}</p>
          <div className={s.chips}>{blockers.map((id) => <Chip key={id} idx={idx} progress={progress} id={id} onOpen={openItem} stateOf={stateOf} />)}</div>
        </>
      ) : (
        <ul className={s.todo}>
          {open.slice(0, 2).map((d) => <li key={d}><span className={s.box} aria-hidden="true" />{d.split(':')[0]}</li>)}
          {open.length > 2 && <li className={s.todoMore}><span className={s.box} aria-hidden="true" />{open.length - 2} more deliverables</li>}
          {open.length === 0 && <li>Every deliverable is ticked{v.hasEvidence ? '' : '; add a link to your work'}.</li>}
        </ul>
      )}
      <button type="button" className={s.linkBtn} onClick={() => openItem('p', v.id)}>Open {v.id}</button>
    </section>
  );
}

// Your activity: a year of logged study, one box per day, like a contribution graph. Hovering a day shows what
// was logged that day. Real sessions only; days after today are left out.
const fmtDay = (iso) => {
  const x = new Date(`${iso}T12:00:00`);
  const n = x.getDate();
  const suf = n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th';
  return `${x.toLocaleDateString('en-GB', { month: 'long' })} ${n}${suf}`;
};
const fmtTime = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
const dayLevel = (m) => (m === 0 ? 0 : m < 30 ? 1 : m < 60 ? 2 : m < 120 ? 3 : 4);
const DAY_ROWS = ['Mon', '', 'Wed', '', 'Fri', '', ''];
function Activity({ progress }) {
  const weeks = useMemo(() => dailyHistory(progress, 53), [progress]);
  const [tip, setTip] = useState(null);
  // On a narrow screen the graph scrolls; open it on the latest weeks, as GitHub does.
  const calRef = useRef(null);
  useEffect(() => { const el = calRef.current; if (el) el.scrollLeft = el.scrollWidth; }, []);
  const days = weeks.flat().filter((x) => !x.future);
  const sessions = days.reduce((a, x) => a + x.sessions, 0);
  const minutes = days.reduce((a, x) => a + x.minutes, 0);
  const activeDays = days.filter((x) => x.minutes > 0).length;
  // A month label sits over the first week that starts in that month, if there is room since the last one.
  const months = [];
  weeks.forEach((w, i) => {
    const first = w.find((x) => x.date.endsWith('-01') || (i === 0));
    if (!first) return;
    const label = new Date(`${(i === 0 ? w[0] : first).date}T12:00:00`).toLocaleDateString('en-GB', { month: 'short' });
    if (!months.length || i - months[months.length - 1].col >= 3) months.push({ col: i, label });
  });
  const show = (e, x) => {
    const box = e.currentTarget.getBoundingClientRect();
    // Anchored to the panel (not the scrolling grid, which would clip it), and kept inside the panel's edges.
    const wrap = e.currentTarget.closest('[data-panel]').getBoundingClientRect();
    const cx = box.left - wrap.left + box.width / 2;
    setTip({ text: x.minutes ? `${fmtTime(x.minutes)} logged on ${fmtDay(x.date)} (${x.sessions} session${x.sessions === 1 ? '' : 's'})` : `No study logged on ${fmtDay(x.date)}`, x: Math.max(150, Math.min(cx, wrap.width - 150)), y: box.top - wrap.top });
  };
  return (
    <section className={`${s.panel} ${s.calPanel}`} data-panel aria-labelledby="pa-h" onMouseLeave={() => setTip(null)}>
      <h2 id="pa-h" className={s.panelH}>Your activity <span className={s.panelSub}>· {sessions} session{sessions === 1 ? '' : 's'} in the last year</span></h2>
      <div ref={calRef} className={s.calScroll} onScroll={() => setTip(null)}>
        <div className={s.cal} role="img" aria-label={`${sessions} study sessions on ${activeDays} days in the last year, ${fmtTime(minutes)} in all.`}>
          {months.map((m) => <span key={m.col} className={s.calMonth} style={{ gridColumn: m.col + 2, gridRow: 1 }}>{m.label}</span>)}
          {DAY_ROWS.map((d, i) => (d ? <span key={d} className={s.calDay} style={{ gridColumn: 1, gridRow: i + 2 }}>{d}</span> : null))}
          {weeks.map((w, wi) => w.map((x, di) => (x.future ? null : (
            <span key={x.date} className={`${s.cell} ${s[`c${dayLevel(x.minutes)}`]}`} style={{ gridColumn: wi + 2, gridRow: di + 2 }}
              onMouseEnter={(e) => show(e, x)} aria-hidden="true" />
          ))))}
        </div>
      </div>
      {tip && <span className={s.calTip} style={{ left: tip.x, top: tip.y }} role="tooltip">{tip.text}</span>}
      <p className={s.calFoot}>
        <span>{sessions === 0 ? 'Log a study session from any competency or project and your days fill in here.' : `Counts the study sessions you log · ${activeDays} active day${activeDays === 1 ? '' : 's'}`}</span>
        <span className={s.calScale} aria-hidden="true">Less{[0, 1, 2, 3, 4].map((l) => <span key={l} className={`${s.cell} ${s[`c${l}`]}`} />)}More</span>
      </p>
    </section>
  );
}

export default function ProjectsLine({ ctx, views, items, stateOf, selectedProject, selectedChallenge }) {
  return (
    <>
      <div className={s.lineCard}><Track ctx={ctx} items={items} selectedProject={selectedProject} selectedChallenge={selectedChallenge} /><Key halts={views.some((v) => v.kind === 'mini')} challenges={items.some((it) => it.kind === 'challenge')} /></div>
      <div className={s.panels}>
        <Activity progress={ctx.progress} />
        <Focus ctx={ctx} views={views} stateOf={stateOf} />
      </div>
    </>
  );
}
