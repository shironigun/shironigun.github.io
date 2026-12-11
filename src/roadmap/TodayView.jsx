import { textKey, backupState, challengeCard, currentPhase, demonstratedHistory, missingPrereqs, nextAction, nextProject as findNextProject, pillarProgress, recommendations, stateOf, stepFunnel, stepsOf, totalMinutes, weekSummary, weeklyHistory } from './logic';
import { exportProgress, update } from './store';
import { useSync } from './sync';
import { PILLAR_ORDER, pillarName, PRIORITY_NAME } from './ui';
import { Glyph } from './canvas/nodes';
import { StepTracker } from './CompetencyDetail';
import { fmtMinutes } from './SessionLog';
import { readiness } from './LadderView';
import v from './Views.module.css';
import o from './Overview.module.css';

// Overview: the state of the whole roadmap on one screen. Each section uses the visual its information needs:
// trends get sparklines, the weekly pace a bar chart, where work stalls a funnel, readiness for the career target a
// gauge, the pillar-by-phase coverage a heatmap, and the one next move a single accent card.

const fmtDate = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const SHORT_PILLAR = { SF: 'Foundations', PM: 'Product', AI: 'Applied AI', EV: 'Evaluation', GV: 'Governance' };
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function Spark({ values, label }) {
  const max = Math.max(...values, 1);
  const w = 96; const h = 32;
  const pts = values.map((x, i) => [(i / Math.max(1, values.length - 1)) * w, h - 2 - (x / max) * (h - 4)]);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className={o.spark} viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <polygon points={`0,${h} ${line} ${w},${h}`} className={o.sparkArea} />
      <polyline points={line} className={o.sparkLine} />
    </svg>
  );
}

function Delta({ value, unit = '', good = true }) {
  if (!value) return <span className={`${o.delta} ${o.deltaFlat}`}>no change</span>;
  const up = value > 0;
  return <span className={`${o.delta} ${up === good ? o.deltaUp : o.deltaDown}`}>{up ? '▲' : '▼'} {Math.abs(value)}{unit}</span>;
}

function Gauge({ value }) {
  // A half circle from 180° to 0°; value 0–1.
  const r = 70; const cx = 90; const cy = 86;
  const a = Math.PI * (1 - Math.min(1, Math.max(0, value)));
  const x = cx + r * Math.cos(a); const y = cy - r * Math.sin(a);
  return (
    <svg className={o.gauge} viewBox="0 0 180 100" aria-hidden="true">
      <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`} className={o.gaugeTrack} />
      {value > 0 && <path d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`} className={o.gaugeValue} />}
    </svg>
  );
}

export default function TodayView({ ctx }) {
  const { idx, progress, openItem, go, ladder } = ctx;
  const targetRung = ladder?.rungs.find((r) => r.id === progress.ladder?.target);
  const rr = targetRung && readiness(idx, progress, ladder, targetRung);
  const phase = currentPhase(idx, progress);
  const ph = idx.phases.find((p) => p.id === phase);
  const all = pillarProgress(idx, progress);
  const week = weekSummary(progress);
  const target = progress.meta.weeklyHours * 60;
  const recs = recommendations(idx, progress, 6).filter((c) => !progress.focus.includes(c.id)).slice(0, 5);
  const next = findNextProject(idx, progress);
  const nextProject = next ? idx.projById.get(next.id) : null;
  const practice = challengeCard(idx, progress); // null (nothing is drawn) while the practice content is switched off
  const backup = backupState(progress);
  const syncState = useSync().state;
  const syncOk = syncState !== 'off' && syncState !== 'error'; // the gist is the backup
  const hist = weeklyHistory(progress, 12);
  const demoHist = demonstratedHistory(progress, 12);
  const maxWeek = Math.max(target, ...hist.map((h) => h.minutes), 1);
  const logged = totalMinutes(progress);
  const recent8 = hist.slice(-8).reduce((a, h) => a + h.minutes, 0) / 8;
  const remaining = Math.max(0, idx.meta.hours * 60 - logged);
  const projection = recent8 > 0 ? new Date(Date.now() + (remaining / recent8) * 7 * 86400000) : null;
  const phaseList = idx.competencies.filter((c) => c.phase === phase);
  const phaseDone = phaseList.filter((c) => stateOf(idx, progress, c.id) === 'done').length;
  const phaseEssentialsLeft = phaseList.filter((c) => c.priority === 'E' && stateOf(idx, progress, c.id) !== 'done').length;
  const lastWeek = hist.at(-2)?.minutes || 0;
  const demo4 = demoHist.at(-1).count - (demoHist.at(-5)?.count || 0);
  const funnel = stepFunnel(idx, progress);
  const drops = funnel.slice(1).map((s, i) => ({ from: funnel[i], to: s, lost: funnel[i].count - s.count })).filter((d) => d.from.count > 0);
  const biggest = drops.reduce((a, d) => (!a || d.lost > a.lost ? d : a), null);
  const nd = nextProject ? nextProject.deliverables.filter((x) => progress.projects[nextProject.id]?.deliverables?.[textKey(x)]).length : 0;
  const nm = nextProject ? missingPrereqs(idx, progress, nextProject.id).length : 0;

  // The one next move: an empty focus first, then the focus item closest to Demonstrated, then the next project.
  const focusClosest = progress.focus
    .map((id) => ({ id, st: stepsOf(idx, progress, id), na: nextAction(idx, progress, id) }))
    .filter((x) => x.na.step >= 0 && stateOf(idx, progress, x.id) !== 'done')
    .sort((a, b) => b.st.count - a.st.count)[0];
  const insight = progress.focus.length === 0 && recs.length
    ? { title: <>Pick your focus: start with <strong>{recs[0].title}</strong>.</>, action: 'Focus on the top 3', run: () => update((d) => { d.focus = recs.slice(0, 3).map((c) => c.id); }, { toast: 'Added three competencies to your focus.' }) }
    : focusClosest
      ? { title: <><strong>{idx.byId.get(focusClosest.id).title}</strong> is <span className={o.pill}>{5 - focusClosest.st.count} step{5 - focusClosest.st.count === 1 ? '' : 's'}</span> from Demonstrated.</>, sub: focusClosest.na.text, action: 'Continue', run: () => openItem('c', focusClosest.id) }
      : nextProject
        ? { title: <><strong>{nextProject.id} · {nextProject.name}</strong> {nm ? <>needs <span className={o.pill}>{nm}</span> more prerequisite{nm === 1 ? '' : 's'}.</> : 'is ready to start.'}</>, action: 'Open project', run: () => openItem('p', nextProject.id) }
        : { title: 'Every project is delivered.', action: 'Open the ladder', run: () => go({ view: 'ladder' }) };
  const paceLine = week.minutes >= target ? 'Weekly target met.' : `${fmtMinutes(target - week.minutes)} to this week's target.`;

  const events = [
    ...(progress.sessions || []).map((s) => ({ t: s.date, kind: 'session', text: `${fmtMinutes(s.minutes)} on ${idx.byId.get(s.ref)?.title || idx.projById.get(s.ref)?.name}`, ref: s.ref })),
    ...Object.entries(progress.comps).filter(([, e]) => ['demonstrated', 'validated'].includes(e.status) && e.updated).map(([id, e]) => ({ t: e.updated.slice(0, 10), kind: 'done', text: `${e.status === 'validated' ? 'Validated' : 'Demonstrated'} ${idx.byId.get(id).title}`, ref: id })),
  ].sort((a, b) => b.t.localeCompare(a.t)).slice(0, 7);

  return (
    <div className={`${v.page} ${v.pageWide} ${o.page}`}>
      <header className={v.pageHead}>
        <div>
          <h1 className={v.pageTitle}>Overview</h1>
          <p className={v.pageSub}>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} · Phase {phase}: {ph.name}</p>
        </div>
      </header>

      {backup.level === 'warn' && !syncOk && (
        <div className={v.banner} role="status">
          <p><strong>{backup.days === null ? 'Your progress has never been backed up.' : `Last backup ${backup.days} days ago, with changes since.`}</strong> It lives only in this browser.</p>
          <button type="button" className={v.btnPrimary} onClick={() => exportProgress()}>Export backup</button>
        </div>
      )}

      <div className={o.grid}>
        {/* Key figures: trends get a sparkline and a change badge; states get a meter. */}
        <section className={`${o.tile} ${o.c3}`} aria-label="Demonstrated">
          <p className={o.tileLabel}>Demonstrated</p>
          <div className={o.tileRow}>
            <p className={o.tileValue}>{all.demonstrated}<span>/{all.total}</span></p>
            <Spark values={demoHist.map((x) => x.count)} label={`Demonstrated over the last 12 weeks, now ${all.demonstrated}`} />
          </div>
          <p className={o.tileSub}><Delta value={demo4} /> in 4 weeks{all.held ? ` · ${all.held} waiting on prerequisites` : ''}</p>
        </section>
        <section className={`${o.tile} ${o.c3}`} aria-label="This week">
          <p className={o.tileLabel}>This week</p>
          <div className={o.tileRow}>
            <p className={o.tileValue}>{(week.minutes / 60).toFixed(1)}<span> / {progress.meta.weeklyHours} h</span></p>
            <Spark values={hist.map((x) => x.minutes)} label="Hours per week over the last 12 weeks" />
          </div>
          <p className={o.tileSub}><Delta value={Math.round(((week.minutes - lastWeek) / 60) * 10) / 10} unit=" h" /> vs last week</p>
        </section>
        <section className={`${o.tile} ${o.c3}`} aria-label="Phase">
          <p className={o.tileLabel}>Phase {phase} of {idx.phases.length}</p>
          <div className={o.tileRow}><p className={o.tileValue}>{pct(phaseDone, phaseList.length)}<span>%</span></p></div>
          <span className={o.meter} aria-hidden="true"><span style={{ width: `${pct(phaseDone, phaseList.length)}%` }} /></span>
          <p className={o.tileSub}>{ph.name} · {phaseEssentialsLeft ? `${phaseEssentialsLeft} essential${phaseEssentialsLeft === 1 ? '' : 's'} left` : 'essentials done'}</p>
        </section>
        <button type="button" className={`${o.tile} ${o.c3} ${o.tileLink}`} onClick={() => (nextProject ? openItem('p', nextProject.id) : go({ view: 'projects' }))}>
          <p className={o.tileLabel}>Next project <span className={o.arrow} aria-hidden="true">↗</span></p>
          <p className={o.tileName} title={nextProject?.name}>{nextProject ? `${nextProject.id} · ${nextProject.name}` : 'All delivered'}</p>
          {nextProject && <><span className={o.meter} aria-hidden="true"><span style={{ width: `${pct(nd, nextProject.deliverables.length)}%` }} /></span>
            <p className={o.tileSub}>{nm ? `${nm} prerequisite${nm === 1 ? '' : 's'} to go` : `${nd}/${nextProject.deliverables.length} deliverables`}</p></>}
        </button>

        {/* The one next move. */}
        <section className={`${o.insight} ${o.c4}`} aria-label="Next move">
          <p className={o.insightTag}>Next move</p>
          <p className={o.insightTitle}>{insight.title}</p>
          {insight.sub && <p className={o.insightSub}>{insight.sub}</p>}
          <p className={o.insightSub}>{paceLine}</p>
          <button type="button" className={o.insightBtn} onClick={insight.run}>{insight.action}</button>
        </section>

        {/* Weekly pace: bars, this week highlighted, the target as a line. */}
        <section className={`${o.card} ${o.c8}`} aria-labelledby="ov-pace">
          <div className={o.cardHead}>
            <h2 id="ov-pace" className={o.cardTitle}>Weekly pace</h2>
            <label className={o.target}>Target <input type="number" min="2" max="40" value={progress.meta.weeklyHours} onChange={(e) => update((d) => { d.meta.weeklyHours = Math.min(40, Math.max(2, Number(e.target.value) || 15)); })} /> h</label>
          </div>
          <div className={o.paceStats}>
            <p><span>{fmtMinutes(logged) || '0 min'}</span>logged in total</p>
            <p><span>{(recent8 / 60).toFixed(1)} h</span>a week, last 8 weeks</p>
            <p><span>{projection ? projection.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '—'}</span>finish at this pace</p>
          </div>
          <div className={o.bars} role="img" aria-label={`Hours per week for the last 12 weeks: ${hist.map((h) => (h.minutes / 60).toFixed(1)).join(', ')}. Weekly target ${progress.meta.weeklyHours} hours.`}>
            <span className={o.targetLine} style={{ bottom: `${(target / maxWeek) * 100}%` }}><span>{progress.meta.weeklyHours} h</span></span>
            {hist.map((h, i) => (
              <span key={h.week} className={o.barCol}>
                <span className={`${o.bar} ${i === hist.length - 1 ? o.barNow : ''}`} style={{ height: `${Math.max(2, (h.minutes / maxWeek) * 100)}%` }} title={`Week of ${fmtDate(h.week)}: ${fmtMinutes(h.minutes) || 'nothing'}`} />
                <span className={o.barLabel}>{i % 2 === hist.length % 2 || i === hist.length - 1 ? (i === hist.length - 1 ? 'Now' : fmtDate(h.week)) : ''}</span>
              </span>
            ))}
          </div>
        </section>

        {/* Focus and the queue: the work itself. */}
        <section className={`${o.card} ${o.c7}`} aria-labelledby="t-focus">
          <div className={o.cardHead}><h2 id="t-focus" className={o.cardTitle}>Your focus <span className={v.count}>{progress.focus.length}/3</span></h2></div>
          {progress.focus.length === 0 && <p className={o.empty}>Nothing in focus yet.</p>}
          <ul className={v.focusCards}>
            {progress.focus.map((id) => {
              const c = idx.byId.get(id);
              const na = nextAction(idx, progress, id);
              return (
                <li key={id} className={`${v.focusCard} ${v[`p_${c.pillar}`]}`}>
                  <div className={v.focusTop}>
                    <Glyph state={stateOf(idx, progress, id)} />
                    <div>
                      <p className={v.crumb}>{pillarName(idx, c.pillar)} · {c.id}</p>
                      <h3 className={v.focusTitle}>{c.title}</h3>
                    </div>
                  </div>
                  <StepTracker steps={stepsOf(idx, progress, id)} compact />
                  <p className={v.focusNext}><span>Next</span> {na.text}</p>
                  <div className={v.focusActions}>
                    <button type="button" className={v.btnPrimary} onClick={() => openItem('c', id)}>Continue</button>
                    <button type="button" className={v.btnGhost} onClick={() => update((d) => { d.focus = d.focus.filter((x) => x !== id); })}>Remove</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={`${o.card} ${o.c5}`} aria-labelledby="t-next">
          <div className={o.cardHead}><h2 id="t-next" className={o.cardTitle}>Next up</h2></div>
          <ol className={v.table}>
            {recs.map((c) => {
              const unlocks = idx.dependents.get(c.id)?.length || 0;
              return (
                <li key={c.id} className={`${v.row} ${v[`p_${c.pillar}`]}`}>
                  <span className={v.rowBar} aria-hidden="true" />
                  <button type="button" className={v.rowMain} onClick={() => openItem('c', c.id)}>
                    <span className={v.rowTitle}>{c.title}</span>
                    <span className={v.rowMeta}>{c.id} · {PRIORITY_NAME[c.priority]}{unlocks ? ` · unlocks ${unlocks}` : ''} · {c.hours} h</span>
                  </button>
                  <button type="button" className={v.btnSoft} disabled={progress.focus.length >= 3} onClick={() => update((d) => { d.focus = [...d.focus, c.id]; }, { toast: `Added ${c.title} to your focus.` })}>Add to focus</button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Where competencies stall. */}
        <section className={`${o.card} ${o.c4}`} aria-labelledby="ov-funnel">
          <div className={o.cardHead}><h2 id="ov-funnel" className={o.cardTitle}>Learning funnel</h2><span className={o.cardMeta}>{all.total} competencies</span></div>
          <ol className={o.funnel}>
            {funnel.map((s, i) => (
              <li key={s.name}>
                <span className={o.fName}>{s.name}</span>
                <span className={o.fTrack}><span className={o.fBar} style={{ width: `${Math.max(s.count ? 3 : 0, pct(s.count, all.total))}%`, opacity: 1 - i * 0.11 }} /></span>
                <span className={o.fCount}>{s.count}</span>
              </li>
            ))}
          </ol>
          {biggest && biggest.lost > 0 && <p className={o.cardFoot}>Biggest drop: {biggest.from.name} → {biggest.to.name} ({biggest.lost})</p>}
        </section>

        {/* Readiness for the career target: one score. */}
        <button type="button" className={`${o.card} ${o.c4} ${o.gaugeCard}`} onClick={() => go({ view: 'ladder', ...(targetRung ? { at: targetRung.id } : {}) })}>
          <div className={o.cardHead}><h2 className={o.cardTitle}>Career readiness</h2><span className={o.arrow} aria-hidden="true">↗</span></div>
          {targetRung ? (
            <>
              <div className={o.gaugeWrap}>
                <Gauge value={rr.pct} />
                <p className={o.gaugeNum}>{Math.round(rr.pct * 100)}<span>%</span></p>
              </div>
              <p className={o.gaugeName}>{targetRung.title}</p>
              <div className={o.gaugeStats}>
                <p><span>{rr.met}/{rr.reqs.length}</span>learnt</p>
                <p><span>{rr.shown}/{targetRung.show.length}</span>shown</p>
                <p><span>{Math.round(rr.hours)} h</span>in the rung</p>
              </div>
            </>
          ) : <p className={o.empty}>No career target yet. Pick a rung on the ladder.</p>}
        </button>

        {/* Recent activity as a feed. */}
        <section className={`${o.card} ${o.c4} ${o.feedCard}`} aria-labelledby="t-hist">
          <div className={o.cardHead}><h2 id="t-hist" className={o.cardTitle}>Recent activity</h2></div>
          {events.length === 0 ? <p className={o.empty}>No activity yet.</p> : (
            <ul className={o.feed}>
              {events.map((e, i) => (
                <li key={`${e.t}-${i}`} className={e.kind === 'done' ? o.feedDone : ''}>
                  <span className={o.feedDot} aria-hidden="true" />
                  <button type="button" className={o.feedText} onClick={() => openItem(idx.projById.has(e.ref) ? 'p' : 'c', e.ref)}>{e.text}</button>
                  <span className={o.feedDate}>{fmtDate(e.t)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Practice challenge: the next one to try. Honour system; no reference content is ever shown here. */}
        {practice && (
          <section className={`${o.card} ${o.c12}`} aria-labelledby="ov-practice">
            <div className={o.cardHead}><h2 id="ov-practice" className={o.cardTitle}>Practice challenge</h2><span className={o.cardMeta}>{practice.state === 'draft' ? 'In progress' : practice.ready ? 'Ready' : 'Later'}</span></div>
            <p className={o.tileName} title={practice.title}>{practice.id} · {practice.title}</p>
            <p className={o.tileSub}>{practice.type === 'defence' ? 'Defence' : 'Diagnostic'} · {practice.minutes} min · best after {practice.bestAfter.map((b) => b.title).join(', ')}</p>
            <div><button type="button" className={v.btnPrimary} onClick={() => openItem('h', practice.id)}>{practice.state === 'draft' ? 'Continue the challenge' : 'Open the challenge'}</button></div>
            <p className={o.cardFoot}>{practice.label}</p>
          </section>
        )}

        {/* Coverage: pillar by phase as a heatmap. */}
        <section className={`${o.card} ${o.c12}`} aria-labelledby="t-matrix">
          <div className={o.cardHead}>
            <h2 id="t-matrix" className={o.cardTitle}>Coverage by pillar and phase</h2>
            <span className={o.scale} aria-hidden="true">0%{[0, 0.25, 0.5, 0.75, 1].map((h) => <i key={h} style={{ '--h': h }} />)}100%</span>
          </div>
          <div className={v.matrixWrap}>
            <table className={`${v.matrix} ${o.heat}`}>
              <colgroup><col className={v.matrixLabel} />{idx.phases.map((p) => <col key={p.id} />)}<col /></colgroup>
              <thead><tr><th scope="col"><span className="visually-hidden">Pillar</span></th>{idx.phases.map((p) => <th key={p.id} scope="col"><span className={v.longLabel}>Phase {p.id}</span><span className={v.shortLabel}><span aria-hidden="true">P{p.id}</span><span className="visually-hidden">Phase {p.id}</span></span></th>)}<th scope="col"><span className={v.longLabel}>Total</span><span className={v.shortLabel}><span aria-hidden="true">All</span><span className="visually-hidden">Total</span></span></th></tr></thead>
              <tbody>
                {PILLAR_ORDER.map((p) => {
                  const pp = pillarProgress(idx, progress, p);
                  return (
                    <tr key={p} className={v[`p_${p}`]}>
                      <th scope="row"><span className={v.rowBar} aria-hidden="true" /><span className={v.longLabel}>{pillarName(idx, p)}</span><span className={v.shortLabel}>{SHORT_PILLAR[p]}</span></th>
                      {idx.phases.map((phx) => {
                        const list = idx.competencies.filter((c) => c.pillar === p && c.phase === phx.id);
                        const done = list.filter((c) => stateOf(idx, progress, c.id) === 'done').length;
                        return (
                          <td key={phx.id}>
                            {list.length ? (
                              <button type="button" className={o.heatCell} style={{ '--h': done / list.length, color: done / list.length > 0.55 ? '#fff' : undefined }} onClick={() => go({ view: 'map' })} aria-label={`${pillarName(idx, p)}, phase ${phx.id}: ${done} of ${list.length} demonstrated`}>
                                {done}/{list.length}
                              </button>
                            ) : <span className={v.cellEmpty} aria-label="None">·</span>}
                          </td>
                        );
                      })}
                      <td className={v.cellTotal}>{pp.demonstrated}/{pp.total}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
