import { useEffect, useMemo, useRef, useState } from 'react';
import { dailyHistory, projectDependencies } from './logic';
import { Chip } from './ui';
import { layout, haltCaptionBoxes, Y, ST, HALT } from './projectsLayout';
import s from './Projects.module.css';

// One label and glyph per computed state, shared by the line, the board and the focus panel.
export const STATE_UI = {
  counts: { label: 'Counts', glyph: 'done' },
  held: { label: "Doesn't count yet", glyph: 'held' },
  locked: { label: 'Locked', glyph: 'locked' },
  active: { label: 'In progress', glyph: 'active' },
  ready: { label: 'Ready to start', glyph: 'available' },
};
export const stateLabel = (v) => (v.state === 'counts' && v.status === 'validated' ? 'Validated' : STATE_UI[v.state].label);

// Short station labels (the full name is in the preview and the panel).
const SHORT = { P1: 'Invoice checker', P2: 'RAG assistant', P3: 'Ticket agent', P4: 'Eval plan', P5: 'Proposal', M1: 'Refund app', M3: 'Ops lifecycle' };
const shortName = (v) => SHORT[v.id] || v.project.name.split(' ').slice(0, 2).join(' ');
const stationNote = (v) => {
  const blockers = [...v.missingProjects, ...v.missingCompetencies];
  if (v.state === 'held') return `held · needs ${blockers.slice(0, 2).join(', ')}${blockers.length > 2 ? ` +${blockers.length - 2}` : ''}`;
  if (v.state === 'locked') return 'locked';
  if (v.state === 'active') return `in progress · ${v.deliverablesDone}/${v.deliverablesTotal}`;
  if (v.state === 'ready') return 'ready to start';
  return v.status === 'validated' ? 'validated' : 'counts';
};

function Preview({ v, pos }) {
  const needs = [...v.missingProjects, ...v.missingCompetencies];
  // Main-line stations sit near the top of the card, so their preview opens below the label; the branch's opens above.
  return (
    <div className={`${s.preview} ${pos.branch ? s.previewUp : ''}`} style={{ left: pos.x, top: pos.branch ? pos.y - ST.h / 2 - 10 : pos.y + ST.h / 2 + 58 }} role="tooltip">
      <p className={s.pvTitle}>{v.id} · {v.project.name}</p>
      <p className={s.pvLine}>{stateLabel(v)}{v.isNext ? ' · you are here' : ''}</p>
      {v.startable === false && <p className={s.pvLine}>Not ready: {v.startableReason}</p>}
      <p className={s.pvLine}>Required {v.requiredMet}/{v.required.length} · Deliverables {v.deliverablesDone}/{v.deliverablesTotal}</p>
      {needs.length > 0 && <p className={s.pvLine}>{v.state === 'held' ? 'Counts once' : 'Needs'} {needs.slice(0, 4).join(', ')}{needs.length > 4 ? ` +${needs.length - 4}` : ''}</p>}
      <p className={s.pvHint}>Click for details</p>
    </div>
  );
}

const HALT_NOTE = { counts: 'counts', held: 'held', locked: 'locked', active: 'in progress', ready: 'ready' };
// A mini-project halt: a small rounded square on the main line, with the same states, preview and click as a station.
function Halt({ v, p, selected, openItem, onKey, setHover }) {
  const note = v.startable === false ? 'Not ready' : HALT_NOTE[v.state];
  const cap = haltCaptionBoxes(p);
  return (
    <div>
      <button type="button" data-station={v.id} className={`${s.station} ${s.halt} ${s[`st_${v.state}`]} ${selected ? s.isSelected : ''}`}
        style={{ left: p.x - HALT / 2, top: p.y - HALT / 2, width: HALT, height: HALT }}
        onClick={() => openItem('p', v.id)} onKeyDown={(e) => onKey(e, v.id)} onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(v.id)} onBlur={() => setHover(null)}
        aria-current={selected ? 'true' : undefined}
        aria-label={`${v.id} ${v.project.name}, mini-project, phase ${v.phase}. ${v.startable === false ? 'Not ready. ' : ''}${stateLabel(v)}. Open details.`}>
        {v.id}
      </button>
      <span className={`${s.haltName} ${s.haltLbl}`} style={{ left: (cap.name.x0 + cap.name.x1) / 2, width: p.capW, top: cap.name.y0, height: cap.name.y1 - cap.name.y0 }} onClick={() => openItem('p', v.id)} onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)}>{shortName(v)}</span>
      <span className={`${s.haltNote} ${s.haltLbl}`} style={{ left: (cap.note.x0 + cap.note.x1) / 2, width: p.capW, top: cap.note.y0, height: cap.note.y1 - cap.note.y0 }} onClick={() => openItem('p', v.id)} onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)}>{note}</span>
    </div>
  );
}

function Track({ ctx, views, selectedProject }) {
  const { openItem } = ctx;
  const deps = useMemo(() => projectDependencies(ctx.idx), [ctx.idx]);
  const L = useMemo(() => layout(views, ctx.idx.phases, deps), [views, ctx.idx.phases, deps]);
  const [hover, setHover] = useState(null);
  const next = views.find((v) => v.isNext);
  const nextPos = next ? L.at[next.id] : null;
  const lastX = Math.max(...Object.values(L.at).map((p) => p.x));
  // The blue stretch runs to your position; a branch station colours the main line up to where the branch leaves.
  const reached = !next ? lastX : nextPos.branch ? L.branches.find((b) => b.id === next.id).sx : nextPos.x;
  const branchDone = (id) => { const v = views.find((x) => x.id === id); return v.isNext || v.state === 'counts' || v.state === 'active'; };
  // Open scrolled to your position; when the line overflows, fade the cut edges and offer scroll buttons.
  const scroller = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const measure = () => {
    const el = scroller.current;
    if (el) setEdges({ left: el.scrollLeft > 4, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 });
  };
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = Math.max(0, reached - el.clientWidth / 2);
    measure();
    const ro = new ResizeObserver(measure);
    if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [reached]);
  const scrollBy = (dir) => scroller.current?.scrollBy({ left: dir * Math.max(240, scroller.current.clientWidth * 0.6), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  // Arrow keys move between stations in order.
  const order = views.map((v) => v.id).sort((a, b) => (L.at[a] || L.halts[a]).x - (L.at[b] || L.halts[b]).x); // left to right (the sort is stable)
  const onKey = (e, id) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const i = order.indexOf(id) + (e.key === 'ArrowRight' ? 1 : -1);
    if (i >= 0 && i < order.length) scroller.current?.querySelector(`[data-station="${order[i]}"]`)?.focus();
  };
  const hv = hover && views.find((v) => v.id === hover);
  const posOf = (id) => L.at[id] || L.halts[id];
  return (
    <div className={`${s.trackWrap} ${edges.left ? s.fadeL : ''} ${edges.right ? s.fadeR : ''}`}>
    {edges.left && <button type="button" className={`${s.scrollBtn} ${s.scrollL}`} onClick={() => scrollBy(-1)} aria-label="Scroll the line left">‹</button>}
    {edges.right && <button type="button" className={`${s.scrollBtn} ${s.scrollR}`} onClick={() => scrollBy(1)} aria-label="Scroll the line right">›</button>}
    <div ref={scroller} className={s.scroller} onScroll={measure} role="region" aria-label="Project journey, phase by phase. Scroll sideways to see it all; use the arrow keys to move between projects." tabIndex={0}>
      <div className={s.stage} style={{ width: L.width, height: L.height }}>
        <svg className={s.svg} width={L.width} height={L.height} aria-hidden="true">
          {L.branches.map((b) => <path key={b.id} d={b.d} className={branchDone(b.id) ? s.trackDone : s.track} />)}
          <line x1={L.stops[0].x} y1={Y} x2={lastX} y2={Y} className={s.track} />
          <line x1={L.stops[0].x} y1={Y} x2={reached} y2={Y} className={s.trackDone} />
          {L.stops.map((st) => <circle key={st.phase.id} cx={st.x} cy={Y} r={15} className={st.x <= reached ? s.stopDone : s.stop} />)}
        </svg>
        {L.stops.map((st) => (
          <div key={st.phase.id}>
            <span className={s.phaseLbl} style={{ left: st.x, top: Y - 52 }} title={st.phase.name}>Phase {st.phase.id}</span>
            {!views.some((v) => v.phase === st.phase.id) && <span className={s.noProj} style={{ left: st.x, top: Y + 28 }}>no project</span>}
          </div>
        ))}
        {views.map((v) => {
          if (v.kind === 'mini') return <Halt key={v.id} v={v} p={L.halts[v.id]} selected={selectedProject === v.id} openItem={openItem} onKey={onKey} setHover={setHover} />;
          const p = L.at[v.id];
          return (
            <div key={v.id}>
              {v.isNext && <span className={`${s.here} ${v.state === 'held' ? s.hereHeld : ''}`} style={{ left: p.x, top: p.y - ST.h / 2 - 34 }}>You are here</span>}
              <button type="button" data-station={v.id} className={`${s.station} ${s[`st_${v.state}`]} ${v.isNext ? s.isNext : ''} ${selectedProject === v.id ? s.isSelected : ''}`}
                style={{ left: p.x - ST.w / 2, top: p.y - ST.h / 2, width: ST.w, height: ST.h }}
                onClick={() => openItem('p', v.id)} onKeyDown={(e) => onKey(e, v.id)} onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(v.id)} onBlur={() => setHover(null)}
                aria-current={selectedProject === v.id ? 'true' : undefined}
                aria-label={`${v.id} ${v.project.name}, phase ${v.phase}. ${stateLabel(v)}.${v.isNext ? ' You are here.' : ''} Open details.`}>
                {v.id}
              </button>
              <span className={s.stLbl} style={{ left: p.x, top: p.y + ST.h / 2 + 10 }} onClick={() => openItem('p', v.id)} onMouseEnter={() => setHover(v.id)} onMouseLeave={() => setHover(null)}>
                <span className={s.stLblName}>{shortName(v)}</span>
                <span className={s.stLblNote}>{stationNote(v)}{p.branch ? ` · branch from ${deps.filter((d) => d.to === v.id).map((d) => d.from).join(', ')}` : ''}</span>
              </span>
            </div>
          );
        })}
        {hv && <Preview v={hv} pos={posOf(hv.id)} />}
      </div>
    </div>
    </div>
  );
}

// The key: what every element of the line means, drawn with the line's own shapes.
function Key({ halts }) {
  const items = [
    [s.kTrackDone, 'Track behind you: the suggested order, coloured up to where you are'],
    [s.kTrack, 'Track ahead'],
    [s.kStop, 'Phase stop (a phase with no project says so)'],
    ...(halts ? [[s.kHalt, 'Mini-project halt: a short practice project on the main line, not a station']] : []),
    [s.kBranch, 'Branch: a project that needs an earlier one and feeds a later one (P4 needs P2, and P5 needs P4)'],
    [s.kNext, 'You are here: your next project'],
    [s.kReady, 'Ready or in progress'],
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
  const blockers = [...v.missingProjects, ...v.missingCompetencies];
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

export default function ProjectsLine({ ctx, views, stateOf, selectedProject }) {
  return (
    <>
      <div className={s.lineCard}><Track ctx={ctx} views={views} selectedProject={selectedProject} /><Key halts={views.some((v) => v.kind === 'mini')} /></div>
      <div className={s.panels}>
        <Activity progress={ctx.progress} />
        <Focus ctx={ctx} views={views} stateOf={stateOf} />
      </div>
    </>
  );
}
